import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDonationReview } from "../validations/apiValidators.js";

test("donation reviews require a whole-number rating from one to five", () => {
  assert.deepEqual(validateDonationReview({ rating: 5, comment: "Helpful handoff." }), []);
  assert.ok(validateDonationReview({ rating: 0 }).length > 0);
  assert.ok(validateDonationReview({ rating: 4.5 }).length > 0);
});

test("donation review comments are optional, bounded, and reject extra fields", () => {
  assert.deepEqual(validateDonationReview({ rating: 3 }), []);
  assert.ok(validateDonationReview({ rating: 3, comment: "x".repeat(1001) }).length > 0);
  assert.ok(validateDonationReview({ rating: 3, donor: "someone-else" }).length > 0);
});
