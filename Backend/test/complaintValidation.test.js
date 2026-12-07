import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateComplaint,
  validateComplaintReview,
} from "../validations/apiValidators.js";

test("issue reports require a valid donation, category, and useful description", () => {
  const details = {
    donationId: "507f1f77bcf86cd799439011",
    category: "collection",
    description: "The scheduled pickup did not take place.",
  };
  assert.deepEqual(validateComplaint(details), []);
  assert.ok(validateComplaint({ ...details, category: "unknown" }).length > 0);
  assert.ok(validateComplaint({ ...details, description: "  " }).length > 0);
});

test("closing an issue report requires a note for the reporter", () => {
  assert.deepEqual(validateComplaintReview({ status: "in_review" }), []);
  assert.ok(validateComplaintReview({ status: "resolved" }).length > 0);
  assert.deepEqual(
    validateComplaintReview({ status: "resolved", adminNote: "Pickup arranged." }),
    [],
  );
});
