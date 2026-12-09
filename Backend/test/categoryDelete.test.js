import assert from "node:assert/strict";
import { test } from "node:test";
import { deleteCategory } from "../controllers/categoryController.js";
import Category from "../models/Category.js";
import Item from "../models/Item.js";

const categoryId = "507f1f77bcf86cd799439011";
const category = { _id: categoryId, slug: "home-goods" };

test("category deletion succeeds when no donation items use it", async () => {
  const originalFindById = Category.findById;
  const originalExists = Item.exists;
  let wasDeleted = false;
  Category.findById = async () => ({
    ...category,
    deleteOne: async () => {
      wasDeleted = true;
    },
  });
  Item.exists = async () => null;
  const response = {
    json(payload) {
      this.payload = payload;
      return this;
    },
  };

  try {
    await deleteCategory({ params: { id: categoryId } }, response);
    assert.equal(wasDeleted, true);
    assert.deepEqual(response.payload, {
      success: true,
      message: "Category deleted.",
    });
  } finally {
    Category.findById = originalFindById;
    Item.exists = originalExists;
  }
});

test("category deletion is rejected when donation items reference it", async () => {
  const originalFindById = Category.findById;
  const originalExists = Item.exists;
  let wasDeleted = false;
  Category.findById = async () => ({
    ...category,
    deleteOne: async () => {
      wasDeleted = true;
    },
  });
  Item.exists = async () => ({ _id: "item-id" });

  try {
    await assert.rejects(
      deleteCategory({ params: { id: categoryId } }, { json() {} }),
      (error) => error.statusCode === 409,
    );
    assert.equal(wasDeleted, false);
  } finally {
    Category.findById = originalFindById;
    Item.exists = originalExists;
  }
});
