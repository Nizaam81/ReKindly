import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      unique: true,
    },
    itemTypes: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      required: true,
      validate: [
        {
          validator: (itemTypes) => itemTypes.length > 0,
          message: "Add at least one item type",
        },
        {
          validator: (itemTypes) => itemTypes.length <= 50,
          message: "A category can have at most 50 item types",
        },
        {
          validator: (itemTypes) =>
            new Set(itemTypes.map((itemType) => itemType.toLowerCase())).size ===
            itemTypes.length,
          message: "Item types must be unique",
        },
      ],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categorySchema.index({ isActive: 1, name: 1 });

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

export default Category;
