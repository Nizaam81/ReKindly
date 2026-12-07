import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateCategory,
  validateCategoryUpdate,
  validateDonation,
} from "../validations/apiValidators.js";

test("category validation accepts custom keys and rejects duplicate item types", () => {
  const category = {
    name: "Home goods",
    slug: "home-goods",
    itemTypes: ["Books", "Bedding"],
  };
  assert.deepEqual(validateCategory(category), []);
  assert.deepEqual(validateCategoryUpdate({ isActive: false }), []);
  assert.ok(validateCategoryUpdate({ slug: "new-key" }).length > 0);
  assert.ok(
    validateCategory({ ...category, itemTypes: ["Books", "books"] })
      .includes("Item types must be unique"),
  );
});

test("donation validation accepts a valid non-default category key", () => {
  const errors = validateDonation({
    beneficiaryId: "507f1f77bcf86cd799439011",
    locationId: "507f1f77bcf86cd799439012",
    preferredDate: "2099-01-01",
    timeSlot: "morning",
    items: [{
      category: "home-goods",
      itemType: "Books",
      quantity: 1,
      condition: "good",
    }],
  });
  assert.deepEqual(errors, []);
});
