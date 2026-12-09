import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateCollectionLocation,
  validateCollectionUpdate,
  validateDonation,
} from "../validations/apiValidators.js";

test("declining a collection request requires a bounded non-empty reason", () => {
  assert.deepEqual(
    validateCollectionUpdate({
      status: "declined",
      statusNote: "We cannot accept this donation right now.",
    }),
    [],
  );
  assert.ok(
    validateCollectionUpdate({ status: "declined", statusNote: "  " }).length > 0,
  );
  assert.ok(
    validateCollectionUpdate({
      status: "declined",
      statusNote: "x".repeat(1001),
    }).length > 0,
  );
});

test("scheduling or rescheduling requires a future date and valid time slot", () => {
  const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  assert.deepEqual(
    validateCollectionUpdate({
      status: "scheduled",
      scheduledDate: futureDate,
      timeSlot: "afternoon",
    }),
    [],
  );
  assert.ok(
    validateCollectionUpdate({
      status: "scheduled",
      scheduledDate: "2020-01-01",
      timeSlot: "afternoon",
    }).length > 0,
  );
});

test("donation requests can be created before the donor shares a pickup address", () => {
  const errors = validateDonation({
    beneficiaryId: "507f1f77bcf86cd799439011",
    preferredDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    timeSlot: "morning",
    items: [{
      category: "clothes",
      itemType: "Shirts",
      quantity: 1,
      condition: "good",
    }],
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(
    validateCollectionLocation({ locationId: "507f1f77bcf86cd799439012" }),
    [],
  );
  assert.ok(validateCollectionLocation({ locationId: "invalid" }).length > 0);
});
