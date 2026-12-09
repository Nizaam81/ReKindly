const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const objectIdPattern = /^[a-f\d]{24}$/i;
const categorySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const conditions = ["new", "gently_used", "good", "fair"];
const timeSlots = ["morning", "afternoon", "evening"];
const statuses = [
  "accepted",
  "scheduled",
  "collected",
  "received",
  "completed",
  "cancelled",
  "declined",
];
const complaintCategories = [
  "collection",
  "item_condition",
  "partner_conduct",
  "other",
];
const complaintReviewStatuses = ["in_review", "resolved", "dismissed"];

const isString = (value) => typeof value === "string" && value.trim().length > 0;
const addStringError = (errors, body, field, label) => {
  if (!isString(body[field])) {
    errors.push(`${label} is required`);
  }
};

export const validateRegistration = (body) => {
  const errors = [];
  addStringError(errors, body, "fullName", "Full name");
  if (typeof body.fullName === "string" && body.fullName.length > 100) {
    errors.push("Full name must be at most 100 characters");
  }
  if (!emailPattern.test(body.email || "")) {
    errors.push("A valid email is required");
  }
  if (typeof body.password !== "string" || body.password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }
  if (body.role !== undefined && !["donor", "recipient"].includes(body.role)) {
    errors.push("Role must be donor or recipient");
  }
  if (body.phone !== undefined && typeof body.phone !== "string") {
    errors.push("Phone must be a string");
  }
  return errors;
};

export const validateLogin = (body) => {
  const errors = [];
  if (!emailPattern.test(body.email || "")) {
    errors.push("A valid email is required");
  }
  if (typeof body.password !== "string" || body.password.length === 0) {
    errors.push("Password is required");
  }
  return errors;
};

export const validateBeneficiary = (body) => {
  const errors = [];
  addStringError(errors, body, "name", "Organization or beneficiary name");
  if (typeof body.name === "string" && body.name.length > 150) {
    errors.push("Organization or beneficiary name must be at most 150 characters");
  }
  if (!["ngo", "orphanage", "individual"].includes(body.type)) {
    errors.push("Type must be ngo, orphanage, or individual");
  }
  addStringError(errors, body, "contactName", "Contact name");
  if (typeof body.contactName === "string" && body.contactName.length > 100) {
    errors.push("Contact name must be at most 100 characters");
  }
  if (!emailPattern.test(body.email || "")) {
    errors.push("A valid contact email is required");
  } else if (body.email.length > 254) {
    errors.push("Contact email must be at most 254 characters");
  }
  addStringError(errors, body, "phone", "Contact phone");
  if (typeof body.phone === "string" && body.phone.length > 30) {
    errors.push("Contact phone must be at most 30 characters");
  }
  if (
    body.registrationNumber !== undefined &&
    (typeof body.registrationNumber !== "string" || body.registrationNumber.length > 100)
  ) {
    errors.push("Registration number must be a string up to 100 characters");
  }
  if (
    body.description !== undefined &&
    (typeof body.description !== "string" || body.description.length > 2000)
  ) {
    errors.push("Description must be a string up to 2000 characters");
  }
  return errors;
};

export const validateProfileUpdate = (body) => {
  const errors = [];
  const allowedFields = ["fullName", "phone"];
  for (const field of Object.keys(body)) {
    if (!allowedFields.includes(field)) {
      errors.push(`${field} cannot be updated`);
    }
  }
  addStringError(errors, body, "fullName", "Full name");
  if (typeof body.fullName === "string" && body.fullName.length > 100) {
    errors.push("Full name must be at most 100 characters");
  }
  if (body.phone !== undefined) {
    if (typeof body.phone !== "string") {
      errors.push("Phone must be a string");
    } else if (body.phone.length > 30) {
      errors.push("Phone must be at most 30 characters");
    }
  }
  return errors;
};

export const validateLocation = (body) => {
  const errors = [];
  for (const [field, label, maxLength] of [
    ["label", "Location label", 60],
    ["addressLine1", "Address line 1", 200],
    ["city", "City", 100],
    ["state", "State", 100],
    ["postalCode", "Postal code", 20],
    ["country", "Country", 100],
  ]) {
    addStringError(errors, body, field, label);
    if (typeof body[field] === "string" && body[field].length > maxLength) {
      errors.push(`${label} must be at most ${maxLength} characters`);
    }
  }

  if (
    body.addressLine2 !== undefined &&
    (typeof body.addressLine2 !== "string" || body.addressLine2.length > 200)
  ) {
    errors.push("Address line 2 must be a string up to 200 characters");
  }

  if (body.coordinates !== undefined) {
    const { latitude, longitude } = body.coordinates || {};
    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      errors.push("Coordinates must include valid latitude and longitude");
    }
  }
  return errors;
};

export const validateDonation = (body) => {
  const errors = [];
  if (!objectIdPattern.test(body.beneficiaryId || "")) {
    errors.push("A valid beneficiaryId is required");
  }
  const date = new Date(body.preferredDate);
  if (!body.preferredDate || Number.isNaN(date.valueOf()) || date <= new Date()) {
    errors.push("Preferred pickup date must be in the future");
  }
  if (!timeSlots.includes(body.timeSlot)) {
    errors.push("Time slot must be morning, afternoon, or evening");
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    errors.push("Between 1 and 50 donation items are required");
  } else {
    const itemTypes = new Set();
    body.items.forEach((item, index) => {
      if (
        !item ||
        !isString(item.category) ||
        !categorySlugPattern.test(item.category)
      ) {
        errors.push(`Item ${index + 1} must have a valid category key`);
      }
      if (!isString(item && item.itemType)) {
        errors.push(`Item ${index + 1} must have an itemType`);
      } else {
        const normalizedItemType = item.itemType.trim().toLowerCase();
        if (itemTypes.has(normalizedItemType)) {
          errors.push("Donation item types must be unique");
        }
        itemTypes.add(normalizedItemType);
      }
      if (!Number.isInteger(item && item.quantity) || item.quantity < 1 || item.quantity > 10000) {
        errors.push(`Item ${index + 1} quantity must be an integer from 1 to 10000`);
      }
      if (!conditions.includes(item && item.condition)) {
        errors.push(`Item ${index + 1} condition is invalid`);
      }
      if (item && item.description !== undefined && typeof item.description !== "string") {
        errors.push(`Item ${index + 1} description must be a string`);
      }
    });
  }
  if (body.notes !== undefined && typeof body.notes !== "string") {
    errors.push("Notes must be a string");
  }
  return errors;
};

export const validateCollectionLocation = (body) => {
  const errors = [];
  if (!objectIdPattern.test(body.locationId || "")) {
    errors.push("A valid locationId is required");
  }
  return errors;
};

const validateCategoryItemTypes = (itemTypes, errors) => {
  if (
    !Array.isArray(itemTypes) ||
    itemTypes.length === 0 ||
    itemTypes.length > 50
  ) {
    errors.push("Between 1 and 50 item types are required");
    return;
  }

  const normalizedTypes = new Set();
  itemTypes.forEach((itemType, index) => {
    if (!isString(itemType) || itemType.length > 100) {
      errors.push(`Item type ${index + 1} must be a non-empty string up to 100 characters`);
      return;
    }
    const normalized = itemType.trim().toLowerCase();
    if (normalizedTypes.has(normalized)) {
      errors.push("Item types must be unique");
    }
    normalizedTypes.add(normalized);
  });
};

export const validateCategory = (body) => {
  const errors = [];
  addStringError(errors, body, "name", "Category name");
  if (body.name && body.name.length > 100) {
    errors.push("Category name must be at most 100 characters");
  }
  if (typeof body.slug !== "string" || !categorySlugPattern.test(body.slug)) {
    errors.push("Category key must use lowercase letters, numbers, and hyphens");
  }
  validateCategoryItemTypes(body.itemTypes, errors);
  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    errors.push("isActive must be a boolean");
  }
  return errors;
};

export const validateCategoryUpdate = (body) => {
  const errors = [];
  const editableFields = ["name", "itemTypes", "isActive"];
  const suppliedFields = Object.keys(body);

  if (suppliedFields.length === 0) {
    errors.push("At least one category field is required");
  }
  for (const field of suppliedFields) {
    if (!editableFields.includes(field)) {
      errors.push(`${field} cannot be updated`);
    }
  }
  if (body.name !== undefined) {
    addStringError(errors, body, "name", "Category name");
    if (body.name.length > 100) {
      errors.push("Category name must be at most 100 characters");
    }
  }
  if (body.itemTypes !== undefined) {
    validateCategoryItemTypes(body.itemTypes, errors);
  }
  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    errors.push("isActive must be a boolean");
  }
  return errors;
};

export const validateCollectionUpdate = (body) => {
  const errors = [];
  if (!statuses.includes(body.status)) {
    errors.push("A valid collection status is required");
  }
  if (body.status === "scheduled") {
    const scheduledDate = new Date(body.scheduledDate);
    if (
      !body.scheduledDate ||
      Number.isNaN(scheduledDate.valueOf()) ||
      scheduledDate <= new Date()
    ) {
      errors.push("A future scheduledDate is required when scheduling");
    }
    if (body.timeSlot !== undefined && !timeSlots.includes(body.timeSlot)) {
      errors.push("Time slot must be morning, afternoon, or evening");
    }
  }
  if (body.statusNote !== undefined && typeof body.statusNote !== "string") {
    errors.push("Status note must be a string");
  } else if (body.statusNote && body.statusNote.length > 1000) {
    errors.push("Status note must be at most 1000 characters");
  }
  if (
    body.status === "declined" &&
    (typeof body.statusNote !== "string" || !body.statusNote.trim())
  ) {
    errors.push("A reason is required when declining a collection request");
  }
  return errors;
};

export const validateComplaint = (body) => {
  const errors = [];
  if (
    typeof body.donationId !== "string" ||
    !objectIdPattern.test(body.donationId)
  ) {
    errors.push("A valid donationId is required");
  }
  if (!complaintCategories.includes(body.category)) {
    errors.push("Choose a valid issue category");
  }
  if (!isString(body.description)) {
    errors.push("Describe the issue");
  } else if (body.description.trim().length < 10) {
    errors.push("Issue description must be at least 10 characters");
  } else if (body.description.length > 2000) {
    errors.push("Issue description must be at most 2000 characters");
  }
  return errors;
};

export const validateComplaintReview = (body) => {
  const errors = [];
  if (!complaintReviewStatuses.includes(body.status)) {
    errors.push("Choose a valid review status");
  }
  if (body.adminNote !== undefined) {
    if (typeof body.adminNote !== "string") {
      errors.push("Admin note must be a string");
    } else if (body.adminNote.length > 1000) {
      errors.push("Admin note must be at most 1000 characters");
    }
  }
  if (
    ["resolved", "dismissed"].includes(body.status) &&
    !isString(body.adminNote)
  ) {
    errors.push("Add a note when closing an issue report");
  }
  return errors;
};

export const validateBeneficiaryReview = (body) => {
  const errors = [];
  for (const field of Object.keys(body)) {
    if (!["status", "note"].includes(field)) {
      errors.push(`${field} cannot be submitted with a partner review`);
    }
  }
  if (!["verified", "rejected"].includes(body.status)) {
    errors.push("Status must be verified or rejected");
  }
  if (body.note !== undefined) {
    if (typeof body.note !== "string") {
      errors.push("Verification note must be a string");
    } else if (body.note.length > 1000) {
      errors.push("Verification note must be at most 1000 characters");
    }
  }
  if (body.status === "rejected" && !isString(body.note)) {
    errors.push("Add a note when rejecting a partner application");
  }
  return errors;
};

export const validateDonationReview = (body) => {
  const errors = [];
  for (const field of Object.keys(body)) {
    if (!["rating", "comment"].includes(field)) {
      errors.push(`${field} cannot be submitted with a donation review`);
    }
  }
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    errors.push("Rating must be a whole number from 1 to 5");
  }
  if (body.comment !== undefined) {
    if (typeof body.comment !== "string") {
      errors.push("Review comment must be a string");
    } else if (body.comment.length > 1000) {
      errors.push("Review comment must be at most 1000 characters");
    }
  }
  return errors;
};
