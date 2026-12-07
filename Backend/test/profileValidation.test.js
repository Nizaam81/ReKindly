import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateBeneficiary,
  validateLocation,
  validateProfileUpdate,
} from "../validations/apiValidators.js";

test("profile updates allow name and phone but protect account email", () => {
  assert.deepEqual(validateProfileUpdate({ fullName: "Reuse User", phone: "" }), []);
  assert.ok(validateProfileUpdate({ fullName: "Reuse User", email: "new@example.test" }).length > 0);
  assert.ok(validateProfileUpdate({ fullName: " ", phone: "123" }).length > 0);
});

test("beneficiary profile validation enforces model field limits", () => {
  const profile = {
    name: "Community Center",
    type: "ngo",
    contactName: "Contact Person",
    email: "contact@example.test",
    phone: "555-0123",
    description: "A local reuse organization.",
  };
  assert.deepEqual(validateBeneficiary(profile), []);
  assert.ok(validateBeneficiary({ ...profile, description: "a".repeat(2001) }).length > 0);
});

test("location validation enforces address model field limits", () => {
  const address = {
    label: "Home",
    addressLine1: "12 Reuse Street",
    city: "Portland",
    state: "Oregon",
    postalCode: "97201",
    country: "United States",
  };
  assert.deepEqual(validateLocation(address), []);
  assert.ok(validateLocation({ ...address, label: "a".repeat(61) }).length > 0);
});
