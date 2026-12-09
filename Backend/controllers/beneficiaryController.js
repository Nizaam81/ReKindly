import Beneficiary from "../models/Beneficiary.js";
import Donation from "../models/Donation.js";
import User from "../models/User.js";
import {
  createVerificationDocumentUrl,
  deleteVerificationDocument,
  uploadVerificationDocument,
} from "../config/cloudinary.js";
import httpError from "../utils/httpError.js";
import { createNotificationBatch } from "../utils/notificationEvents.js";

const getDocumentDetails = (upload, file) => ({
  ...upload,
  originalName: file.originalname.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255),
  uploadedAt: new Date(),
});

export const onboardBeneficiary = async (req, res) => {
  const existing = await Beneficiary.exists({ user: req.user._id });
  if (existing) {
    throw httpError(409, "A beneficiary profile already exists for this account");
  }

  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  const uploadedDocument = await uploadVerificationDocument(req.file);
  const verificationDocument = getDocumentDetails(uploadedDocument, req.file);
  let beneficiary;
  try {
    beneficiary = await Beneficiary.create({
      ...req.body,
      user: req.user._id,
      verificationDocument,
      verificationStatus: "pending",
    });
  } catch (error) {
    try {
      await deleteVerificationDocument(verificationDocument.publicId);
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Partner onboarding failed and the uploaded document could not be removed",
      );
    }
    throw error;
  }

  try {
    await createNotificationBatch(
      admins.map((admin) => ({
        recipient: admin._id,
        type: "partner_application",
        title: "New partner application",
        message: `${beneficiary.name} submitted a ${beneficiary.type} profile for verification.`,
        resourceType: "beneficiary",
        resourceId: beneficiary._id,
      })),
    );
  } catch (error) {
    const cleanupResults = await Promise.allSettled([
      Beneficiary.deleteOne({ _id: beneficiary._id }),
      deleteVerificationDocument(verificationDocument.publicId),
    ]);
    const cleanupErrors = cleanupResults
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason);
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [error, ...cleanupErrors],
        "Partner onboarding failed and cleanup was incomplete",
      );
    }
    throw error;
  }

  res.status(201).json({ success: true, data: { beneficiary } });
};

export const listVerifiedBeneficiaries = async (req, res) => {
  const beneficiaries = await Beneficiary.find({
    verificationStatus: "verified",
    isActive: true,
  })
    .select("name type description verificationStatus")
    .sort({ name: 1 });
  res.json({ success: true, data: { beneficiaries } });
};

export const getBeneficiaryReviews = async (req, res) => {
  const beneficiary = await Beneficiary.findOne({
    _id: req.params.id,
    verificationStatus: "verified",
    isActive: true,
  }).select("_id");
  if (!beneficiary) {
    throw httpError(404, "Verified community partner not found");
  }

  const reviewFilter = {
    beneficiary: beneficiary._id,
    status: "completed",
    "review.rating": { $gte: 1 },
  };
  const [summary, reviewedDonations] = await Promise.all([
    Donation.aggregate([
      { $match: reviewFilter },
      {
        $group: {
          _id: null,
          ratingCount: { $sum: 1 },
          averageRating: { $avg: "$review.rating" },
        },
      },
    ]),
    Donation.find(reviewFilter)
      .select("review")
      .sort({ "review.createdAt": -1 })
      .limit(50),
  ]);
  const ratingSummary = summary[0];
  const reviews = reviewedDonations.map((donation) => ({
    _id: donation._id,
    rating: donation.review.rating,
    comment: donation.review.comment,
    createdAt: donation.review.createdAt,
  }));

  res.json({
    success: true,
    data: {
      summary: {
        ratingCount: ratingSummary?.ratingCount || 0,
        averageRating: ratingSummary
          ? Math.round(ratingSummary.averageRating * 10) / 10
          : null,
      },
      reviews,
    },
  });
};

export const getMyBeneficiary = async (req, res) => {
  const beneficiary = await Beneficiary.findOne({ user: req.user._id });
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  res.json({ success: true, data: { beneficiary } });
};

export const updateMyBeneficiary = async (req, res) => {
  const beneficiary = await Beneficiary.findOne({ user: req.user._id });
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  const profileFields = [
    "name",
    "type",
    "registrationNumber",
    "contactName",
    "email",
    "phone",
    "description",
  ];
  const updates = {
    name: req.body.name.trim(),
    type: req.body.type,
    registrationNumber: req.body.registrationNumber?.trim() || undefined,
    contactName: req.body.contactName.trim(),
    email: req.body.email.trim().toLowerCase(),
    phone: req.body.phone.trim(),
    description: req.body.description?.trim() || undefined,
  };
  const hasChanges = profileFields.some(
    (field) => (beneficiary[field] || "") !== (updates[field] || ""),
  );
  if (!hasChanges && !req.file) {
    return res.json({
      success: true,
      data: { beneficiary, resubmittedForReview: false },
    });
  }

  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  const uploadedDocument = req.file
    ? getDocumentDetails(await uploadVerificationDocument(req.file), req.file)
    : undefined;
  const previousState = Object.fromEntries([
    ...profileFields.map((field) => [field, beneficiary[field]]),
    ["verificationStatus", beneficiary.verificationStatus],
    ["verificationNote", beneficiary.verificationNote],
    ["verificationDocument", beneficiary.verificationDocument],
  ]);
  Object.assign(beneficiary, updates, {
    verificationStatus: "pending",
    verificationNote: "",
    ...(uploadedDocument && { verificationDocument: uploadedDocument }),
  });
  try {
    await beneficiary.save();
  } catch (error) {
    if (uploadedDocument) {
      try {
        await deleteVerificationDocument(uploadedDocument.publicId);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Partner profile update failed and the uploaded document could not be removed",
        );
      }
    }
    throw error;
  }

  try {
    await createNotificationBatch(
      admins.map((admin) => ({
        recipient: admin._id,
        type: "partner_application",
        title: "Updated partner profile",
        message: `${beneficiary.name} resubmitted an updated profile for verification.`,
        resourceType: "beneficiary",
        resourceId: beneficiary._id,
      })),
    );
  } catch (error) {
    Object.assign(beneficiary, previousState);
    const rollbackResults = await Promise.allSettled([
      beneficiary.save(),
      uploadedDocument
        ? deleteVerificationDocument(uploadedDocument.publicId)
        : Promise.resolve(),
    ]);
    const rollbackErrors = rollbackResults
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason);
    if (rollbackErrors.length > 0) {
      throw new AggregateError(
        [error, ...rollbackErrors],
        "Partner profile update failed and rollback was incomplete",
      );
    }
    throw error;
  }

  if (uploadedDocument && previousState.verificationDocument?.publicId) {
    try {
      await deleteVerificationDocument(previousState.verificationDocument.publicId);
    } catch (error) {
      console.error("Could not remove the replaced partner verification document:", error);
    }
  }

  res.json({
    success: true,
    data: { beneficiary, resubmittedForReview: true },
  });
};

export const getBeneficiaryDocumentUrl = async (req, res) => {
  const beneficiary = await Beneficiary.findById(req.params.id)
    .select("verificationDocument");
  if (!beneficiary?.verificationDocument?.publicId) {
    throw httpError(404, "Verification document not found");
  }

  const url = createVerificationDocumentUrl(beneficiary.verificationDocument);
  res.json({ success: true, data: { url } });
};

export const reviewBeneficiary = async (req, res) => {
  const { status, note } = req.body;
  if (!["verified", "rejected"].includes(status)) {
    throw httpError(400, "Status must be verified or rejected");
  }
  if (note !== undefined && typeof note !== "string") {
    throw httpError(400, "Verification note must be a string");
  }
  const normalizedNote = note?.trim();
  if (status === "rejected" && !normalizedNote) {
    throw httpError(400, "Add a note when rejecting a partner application");
  }

  const beneficiary = await Beneficiary.findById(req.params.id);
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  const previousStatus = beneficiary.verificationStatus;
  const previousNote = beneficiary.verificationNote;
  beneficiary.verificationStatus = status;
  beneficiary.verificationNote = normalizedNote;
  await beneficiary.save();

  const rejectionMessage = normalizedNote
    ? `Your partner application was not approved: ${normalizedNote.slice(0, 440)}`
    : "Your partner application was not approved. Please update your profile and contact support for guidance.";
  try {
    await createNotificationBatch([
      {
        recipient: beneficiary.user,
        type: "verification_update",
        title: status === "verified" ? "Partner profile verified" : "Partner profile needs updates",
        message:
          status === "verified"
            ? "Your profile is verified and can now receive donation requests."
            : rejectionMessage,
        resourceType: "beneficiary",
        resourceId: beneficiary._id,
      },
    ]);
  } catch (error) {
    beneficiary.verificationStatus = previousStatus;
    beneficiary.verificationNote = previousNote;
    try {
      await beneficiary.save();
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Partner review failed and could not be rolled back",
      );
    }
    throw error;
  }

  res.json({ success: true, data: { beneficiary } });
};
