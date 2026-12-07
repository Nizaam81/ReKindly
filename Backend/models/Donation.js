import mongoose from "mongoose";

const donationReviewSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },
    comment: { type: String, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now, required: true },
  },
  { _id: false },
);

const donationSchema = new mongoose.Schema(
  {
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
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },
    items: [{ type: mongoose.Schema.Types.ObjectId, ref: "Item" }],
    review: { type: donationReviewSchema, default: undefined },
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
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

const Donation =
  mongoose.models.Donation || mongoose.model("Donation", donationSchema);

export default Donation;
