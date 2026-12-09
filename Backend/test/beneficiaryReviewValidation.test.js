import assert from "node:assert/strict";
import { test } from "node:test";
import { validateBeneficiaryReview } from "../validations/apiValidators.js";

test("partner verification accepts valid approve and reject decisions", () => {
  assert.deepEqual(validateBeneficiaryReview({ status: "verified" }), []);
  assert.deepEqual(
    validateBeneficiaryReview({
      status: "rejected",
      note: "Please add current registration details.",
    }),
    [],
  );
});

test("rejecting a partner requires a note", () => {
  assert.ok(validateBeneficiaryReview({ status: "rejected" }).length > 0);
  assert.ok(validateBeneficiaryReview({ status: "rejected", note: "  " }).length > 0);
});

test("partner reviews reject invalid statuses and unexpected fields", () => {
  assert.ok(validateBeneficiaryReview({ status: "pending" }).length > 0);
  assert.ok(
    validateBeneficiaryReview({ status: "verified", verificationStatus: "rejected" }).length > 0,
  );
});

test("partner review notes are limited to 1000 characters", () => {
  assert.ok(
    validateBeneficiaryReview({ status: "rejected", note: "x".repeat(1001) }).length > 0,
  );
});
