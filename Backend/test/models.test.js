import assert from "node:assert/strict";
import { test } from "node:test";
import Item from "../models/Item.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";

test("account and item models enforce required roles and donation item fields", async () => {
  const invalidUser = new User({
    fullName: "Sample Person",
    email: "person@example.test",
    passwordHash: "hash",
    role: "superuser",
  });
  await assert.rejects(invalidUser.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors.role);
    return true;
  });

  const invalidItem = new Item({
    donation: "507f1f77bcf86cd799439011",
    category: "vehicles",
    itemType: "sample",
    quantity: 0,
    condition: "broken",
  });
  await assert.rejects(invalidItem.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors.category);
    assert.ok(error.errors.quantity);
    assert.ok(error.errors.condition);
    return true;
  });
});

test("notification model validates recipient events and defaults to unread", async () => {
  const notification = new Notification({
    recipient: "507f1f77bcf86cd799439011",
    eventId: "event-1",
    type: "collection_update",
    title: "Collection update",
    message: "Your collection was scheduled.",
    resourceType: "donation",
    resourceId: "507f1f77bcf86cd799439012",
  });
  await notification.validate();
  assert.equal(notification.readAt, null);

  notification.type = "unknown";
  await assert.rejects(notification.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors.type);
    return true;
  });
});

test("password credentials are salted and verifiable", async () => {
  const hash = await hashPassword("reuse-connect-password");
  assert.notEqual(hash, "reuse-connect-password");
  assert.equal(await verifyPassword("reuse-connect-password", hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});
