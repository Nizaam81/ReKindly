import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reporterRole: {
      type: String,
      enum: ["donor", "recipient"],
      required: true,
    },
    category: {
      type: String,
      enum: ["collection", "item_condition", "partner_conduct", "other"],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["open", "in_review", "resolved", "dismissed"],
      required: true,
      default: "open",
    },
    adminNote: { type: String, trim: true, maxlength: 1000, default: "" },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

complaintSchema.index({ reporter: 1, createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });

const Complaint =
  mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);

export default Complaint;
