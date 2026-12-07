import Beneficiary from "../models/Beneficiary.js";
import Complaint from "../models/Complaint.js";
import Donation from "../models/Donation.js";
import User from "../models/User.js";
import httpError from "../utils/httpError.js";
import { createNotificationBatch } from "../utils/notificationEvents.js";

const populateUserComplaint = (query) =>
  query.populate({
    path: "donation",
    select: "status beneficiary items",
    populate: [
      { path: "beneficiary", select: "name" },
      { path: "items", select: "itemType" },
    ],
  });

const populateAdminComplaint = (query) =>
  query.populate({
    path: "donation",
    select: "status donor beneficiary items",
    populate: [
      { path: "donor", select: "fullName email" },
      { path: "beneficiary", select: "name type" },
      { path: "items", select: "itemType quantity" },
    ],
  });

export const createComplaint = async (req, res) => {
  const donation = await Donation.findById(req.body.donationId).select(
    "donor beneficiary",
  );
  if (!donation) {
    throw httpError(404, "Donation not found");
  }

  let canReport = donation.donor.equals(req.user._id);
  if (req.user.role === "recipient") {
    const beneficiary = await Beneficiary.findOne({
      _id: donation.beneficiary,
      user: req.user._id,
    }).select("_id");
    canReport = Boolean(beneficiary);
  }
  if (!canReport) {
    throw httpError(404, "Donation not found");
  }

  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  const complaint = await Complaint.create({
    donation: donation._id,
    reporter: req.user._id,
    reporterRole: req.user.role,
    category: req.body.category,
    description: req.body.description,
  });

  try {
    await createNotificationBatch(
      admins.map((admin) => ({
        recipient: admin._id,
        type: "complaint_update",
        title: "New donation issue report",
        message: `${req.user.fullName} reported a concern about a donation. Review it in the admin workspace.`,
        resourceType: "complaint",
        resourceId: complaint._id,
      })),
    );
  } catch (error) {
    try {
      await Complaint.deleteOne({ _id: complaint._id });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Issue report creation failed and cleanup was incomplete",
      );
    }
    throw error;
  }

  const result = await populateUserComplaint(Complaint.findById(complaint._id));
  res.status(201).json({ success: true, data: { complaint: result } });
};

export const listMyComplaints = async (req, res) => {
  const complaints = await populateUserComplaint(
    Complaint.find({ reporter: req.user._id }).sort({ createdAt: -1 }).limit(50),
  );
  res.json({ success: true, data: { complaints } });
};

export const listAdminComplaints = async (_req, res) => {
  const complaints = await populateAdminComplaint(
    Complaint.find({})
      .populate("reporter", "fullName email role")
      .sort({ createdAt: -1 })
      .limit(100),
  );
  res.json({ success: true, data: { complaints } });
};

export const reviewComplaint = async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    throw httpError(404, "Issue report not found");
  }

  const previousState = {
    status: complaint.status,
    adminNote: complaint.adminNote,
    reviewedBy: complaint.reviewedBy,
    closedAt: complaint.closedAt,
  };
  const nextAdminNote = req.body.adminNote === undefined
    ? complaint.adminNote
    : req.body.adminNote.trim();
  if (
    complaint.status === req.body.status &&
    complaint.adminNote === nextAdminNote
  ) {
    const result = await populateAdminComplaint(
      Complaint.findById(complaint._id).populate("reporter", "fullName email role"),
    );
    return res.json({ success: true, data: { complaint: result } });
  }

  complaint.status = req.body.status;
  if (req.body.adminNote !== undefined) {
    complaint.adminNote = nextAdminNote;
  }
  complaint.reviewedBy = req.user._id;
  complaint.closedAt = ["resolved", "dismissed"].includes(complaint.status)
    ? previousState.status === complaint.status
      ? previousState.closedAt
      : new Date()
    : null;
  await complaint.save();

  try {
    await createNotificationBatch([
      {
        recipient: complaint.reporter,
        type: "complaint_update",
        title: "Issue report updated",
        message: `Your donation issue report is now ${complaint.status.replace("_", " ")}.`,
        resourceType: "complaint",
        resourceId: complaint._id,
      },
    ]);
  } catch (error) {
    Object.assign(complaint, previousState);
    try {
      await complaint.save();
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "Issue report review failed and its previous state could not be restored",
      );
    }
    throw error;
  }

  const result = await populateAdminComplaint(
    Complaint.findById(complaint._id).populate("reporter", "fullName email role"),
  );
  res.json({ success: true, data: { complaint: result } });
};
