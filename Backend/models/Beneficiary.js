import mongoose from "mongoose";

const beneficiarySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    type: {
      type: String,
      enum: ["ngo", "orphanage", "individual"],
      required: true,
    },
    registrationNumber: { type: String, trim: true, maxlength: 100 },
    contactName: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 2000 },
    verificationDocument: {
      publicId: { type: String, trim: true },
      format: { type: String, trim: true },
      originalName: { type: String, trim: true, maxlength: 255 },
      uploadedAt: Date,
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      required: true,
    },
    verificationNote: { type: String, trim: true, maxlength: 1000 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

beneficiarySchema.index({ verificationStatus: 1, isActive: 1 });

const Beneficiary =
  mongoose.models.Beneficiary ||
  mongoose.model("Beneficiary", beneficiarySchema);

export default Beneficiary;
