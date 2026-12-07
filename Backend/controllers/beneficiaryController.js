import Beneficiary from "../models/Beneficiary.js";
import Donation from "../models/Donation.js";
import User from "../models/User.js";
import httpError from "../utils/httpError.js";
import { createNotificationBatch } from "../utils/notificationEvents.js";

export const onboardBeneficiary = async (req, res) => {
  const existing = await Beneficiary.exists({ user: req.user._id });
  if (existing) {
    throw httpError(409, "A beneficiary profile already exists for this account");
  }

  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  const beneficiary = await Beneficiary.create({
    ...req.body,
    user: req.user._id,
    verificationStatus: "pending",
  });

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
    try {
      await Beneficiary.deleteOne({ _id: beneficiary._id });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Partner onboarding failed and the new profile could not be removed",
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
  if (!hasChanges) {
    return res.json({
      success: true,
      data: { beneficiary, resubmittedForReview: false },
    });
  }

  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  const previousState = Object.fromEntries([
    ...profileFields.map((field) => [field, beneficiary[field]]),
    ["verificationStatus", beneficiary.verificationStatus],
    ["verificationNote", beneficiary.verificationNote],
  ]);
  Object.assign(beneficiary, updates, {
    verificationStatus: "pending",
    verificationNote: "",
  });
  await beneficiary.save();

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
    try {
      await beneficiary.save();
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Partner profile update failed and could not be rolled back",
      );
    }
    throw error;
  }

  res.json({
    success: true,
    data: { beneficiary, resubmittedForReview: true },
  });
};

export const reviewBeneficiary = async (req, res) => {
  const { status, note } = req.body;
  if (!["verified", "rejected"].includes(status)) {
    throw httpError(400, "Status must be verified or rejected");
  }
  if (note !== undefined && typeof note !== "string") {
    throw httpError(400, "Verification note must be a string");
  }

  const beneficiary = await Beneficiary.findById(req.params.id);
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  const previousStatus = beneficiary.verificationStatus;
  const previousNote = beneficiary.verificationNote;
  beneficiary.verificationStatus = status;
  beneficiary.verificationNote = note;
  await beneficiary.save();

  const rejectionMessage = note
    ? `Your partner application was not approved: ${note.slice(0, 440)}`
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
