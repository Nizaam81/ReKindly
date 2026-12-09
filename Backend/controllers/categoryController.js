import Category from "../models/Category.js";
import Item from "../models/Item.js";
import httpError from "../utils/httpError.js";

const duplicateCategoryError = (error) => {
  if (error.code === 11000) {
    throw httpError(409, "A category with this key already exists");
  }
  throw error;
};

export const listActiveCategories = async (_req, res) => {
  const categories = await Category.find({ isActive: true })
    .select("name slug itemTypes")
    .sort({ name: 1 });
  res.json({ success: true, data: { categories } });
};

export const listAdminCategories = async (_req, res) => {
  const categories = await Category.find({}).sort({ name: 1 });
  res.json({ success: true, data: { categories } });
};

export const createCategory = async (req, res) => {
  let category;
  try {
    category = await Category.create(req.body);
  } catch (error) {
    duplicateCategoryError(error);
  }

  res.status(201).json({ success: true, data: { category } });
};

export const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw httpError(404, "Category not found");
  }

  for (const field of ["name", "itemTypes", "isActive"]) {
    if (req.body[field] !== undefined) {
      category[field] = req.body[field];
    }
  }

  try {
    await category.save();
  } catch (error) {
    duplicateCategoryError(error);
  }

  res.json({ success: true, data: { category } });
};

export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw httpError(404, "Category not found");
  }

  if (await Item.exists({ category: category.slug })) {
    throw httpError(
      409,
      "This category is used by existing donations and cannot be deleted. Deactivate it instead.",
    );
  }

  await category.deleteOne();
  res.json({ success: true, message: "Category deleted." });
};
