import mongoose from "mongoose";

const collectionRequestSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true,
      unique: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    beneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Beneficiary",
      required: true,
      index: true,
    },
    preferredDate: { type: Date, required: true },
    scheduledDate: Date,
    timeSlot: {
      type: String,
      enum: ["morning", "afternoon", "evening"],
      required: true,
    },
    status: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "scheduled",
        "collected",
        "received",
        "completed",
        "cancelled",
        "declined",
      ],
      required: true,
      default: "requested",
      index: true,
    },
    statusNote: { type: String, trim: true, maxlength: 1000 },
    acceptedAt: Date,
    collectedAt: Date,
    receivedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    declinedAt: Date,
  },
  { timestamps: true },
);

const CollectionRequest =
  mongoose.models.CollectionRequest ||
  mongoose.model("CollectionRequest", collectionRequestSchema);

export default CollectionRequest;
