import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 80,
    },
    itemType: { type: String, required: true, trim: true, maxlength: 100 },
    quantity: { type: Number, required: true, min: 1, max: 10000 },
    condition: {
      type: String,
      enum: ["new", "gently_used", "good", "fair"],
      required: true,
    },
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

itemSchema.index({ donation: 1, itemType: 1 }, { unique: true });

const Item = mongoose.models.Item || mongoose.model("Item", itemSchema);

export default Item;
