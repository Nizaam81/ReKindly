import assert from "node:assert/strict";
import { test } from "node:test";
import Category from "../models/Category.js";
import Complaint from "../models/Complaint.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Donation from "../models/Donation.js";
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
    category: "",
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

test("category model requires a stable key and unique item types", async () => {
  const category = new Category({
    name: "Home goods",
    slug: "home-goods",
    itemTypes: ["Books", "Bedding"],
  });
  await category.validate();
  assert.equal(category.isActive, true);

  category.itemTypes = ["Books", "books"];
  await assert.rejects(category.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors.itemTypes);
    return true;
  });
});

test("donation reviews enforce whole-star ratings and bounded comments", async () => {
  const donation = new Donation({
    donor: "507f1f77bcf86cd799439011",
    beneficiary: "507f1f77bcf86cd799439012",
    location: "507f1f77bcf86cd799439013",
    review: { rating: 5, comment: "The handoff was smooth." },
  });
  await donation.validate();
  assert.equal(donation.review.rating, 5);
  assert.ok(donation.review.createdAt instanceof Date);

  donation.review.rating = 4.5;
  await assert.rejects(donation.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors["review.rating"]);
    return true;
  });
});

test("declined collection requests retain a decision reason and timestamp", async () => {
  const donation = new Donation({
    donor: "507f1f77bcf86cd799439012",
    beneficiary: "507f1f77bcf86cd799439013",
    location: "507f1f77bcf86cd799439014",
    status: "declined",
  });
  await donation.validate();

  const request = new CollectionRequest({
    donation: "507f1f77bcf86cd799439011",
    donor: "507f1f77bcf86cd799439012",
    beneficiary: "507f1f77bcf86cd799439013",
    preferredDate: new Date("2030-01-01"),
    timeSlot: "morning",
    status: "declined",
    statusNote: "The items are not suitable for our current needs.",
    declinedAt: new Date(),
  });
  await request.validate();
  assert.equal(request.status, "declined");
  assert.ok(request.declinedAt instanceof Date);
});

test("complaint model defaults to an open report and validates the reporter role", async () => {
  const complaint = new Complaint({
    donation: "507f1f77bcf86cd799439011",
    reporter: "507f1f77bcf86cd799439012",
    reporterRole: "donor",
    category: "collection",
    description: "Pickup did not happen as scheduled.",
  });
  await complaint.validate();
  assert.equal(complaint.status, "open");
  assert.equal(complaint.closedAt, null);

  complaint.reporterRole = "admin";
  await assert.rejects(complaint.validate(), (error) => {
    assert.equal(error.name, "ValidationError");
    assert.ok(error.errors.reporterRole);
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

  notification.type = "complaint_update";
  notification.resourceType = "complaint";
  await notification.validate();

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
