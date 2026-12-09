import Beneficiary from "../models/Beneficiary.js";
import Category from "../models/Category.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Donation from "../models/Donation.js";
import Item from "../models/Item.js";
import Location from "../models/Location.js";
import httpError from "../utils/httpError.js";
import {
  createNotificationBatch,
  deleteNotificationBatch,
} from "../utils/notificationEvents.js";

const populatedDonation = (query) =>
  query
    .populate("donor", "fullName email phone")
    .populate("beneficiary", "name type verificationStatus")
    .populate("location")
    .populate("items");

const visibleDonationFilter = async (user) => {
  if (user.role === "admin") {
    return {};
  }
  if (user.role === "donor") {
    return { donor: user._id };
  }

  const beneficiary = await Beneficiary.findOne({ user: user._id }).select("_id");
  return beneficiary ? { beneficiary: beneficiary._id } : { _id: null };
};

export const createDonation = async (req, res) => {
  const categorySlugs = [...new Set(req.body.items.map((item) => item.category))];
  const categories = await Category.find({
    slug: { $in: categorySlugs },
    isActive: true,
  }).select("slug itemTypes");
  const categoryBySlug = new Map(
    categories.map((category) => [category.slug, category]),
  );
  const hasInvalidItemType = req.body.items.some((item) => {
    const category = categoryBySlug.get(item.category);
    return !category || !category.itemTypes.some(
      (itemType) => itemType.toLowerCase() === item.itemType.trim().toLowerCase(),
    );
  });
  if (hasInvalidItemType) {
    throw httpError(400, "Choose an item type from an active category");
  }

  const beneficiary = await Beneficiary.findOne({
    _id: req.body.beneficiaryId,
    verificationStatus: "verified",
    isActive: true,
  });
  if (!beneficiary) {
    throw httpError(404, "Verified beneficiary not found");
  }

  const donation = await Donation.create({
    donor: req.user._id,
    beneficiary: beneficiary._id,
    notes: req.body.notes,
    status: "requested",
  });

  let notificationEventId;
  try {
    const items = await Item.insertMany(
      req.body.items.map((item) => ({ ...item, donation: donation._id })),
    );
    donation.items = items.map((item) => item._id);
    await donation.save();

    await CollectionRequest.create({
      donation: donation._id,
      donor: req.user._id,
      beneficiary: beneficiary._id,
      preferredDate: req.body.preferredDate,
      timeSlot: req.body.timeSlot,
      status: "requested",
    });
    notificationEventId = await createNotificationBatch([
      {
        recipient: beneficiary.user,
        type: "donation_request",
        title: "New donation request",
        message: `${req.user.fullName} requested a doorstep donation for ${beneficiary.name}. Review the collection details in your dashboard.`,
        resourceType: "donation",
        resourceId: donation._id,
      },
    ]);
  } catch (error) {
    const cleanupResults = await Promise.allSettled([
      CollectionRequest.deleteOne({ donation: donation._id }),
      Item.deleteMany({ donation: donation._id }),
      Donation.deleteOne({ _id: donation._id }),
      deleteNotificationBatch(notificationEventId),
    ]);
    const cleanupErrors = cleanupResults
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason);
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [error, ...cleanupErrors],
        "Donation creation failed and cleanup was incomplete",
      );
    }
    throw error;
  }

  const result = await populatedDonation(Donation.findById(donation._id));
  res.status(201).json({ success: true, data: { donation: result } });
};

export const listDonations = async (req, res) => {
  const filter = await visibleDonationFilter(req.user);
  const donations = await populatedDonation(Donation.find(filter).sort({ createdAt: -1 }));
  res.json({ success: true, data: { donations } });
};

export const getDonation = async (req, res) => {
  const filter = await visibleDonationFilter(req.user);
  const donation = await populatedDonation(
    Donation.findOne({ _id: req.params.id, ...filter }),
  );
  if (!donation) {
    throw httpError(404, "Donation not found");
  }

  res.json({ success: true, data: { donation } });
};

export const submitDonationReview = async (req, res) => {
  const donation = await Donation.findOne({
    _id: req.params.id,
    donor: req.user._id,
  }).select("status review");
  if (!donation) {
    throw httpError(404, "Donation not found");
  }
  if (donation.status !== "completed") {
    throw httpError(409, "A review can only be submitted after the handoff is completed");
  }
  if (donation.review?.rating !== undefined) {
    throw httpError(409, "A review has already been submitted for this donation");
  }

  const review = {
    rating: req.body.rating,
    comment: req.body.comment?.trim() || undefined,
    createdAt: new Date(),
  };
  const savedDonation = await Donation.findOneAndUpdate(
    {
      _id: donation._id,
      donor: req.user._id,
      status: "completed",
      "review.rating": { $exists: false },
    },
    { $set: { review } },
    { new: true, runValidators: true },
  ).select("review");
  if (!savedDonation) {
    throw httpError(409, "A review has already been submitted for this donation");
  }

  res.status(201).json({ success: true, data: { review: savedDonation.review } });
};

export const listCollectionRequests = async (req, res) => {
  let filter = {};
  if (req.user.role === "donor") {
    filter = { donor: req.user._id };
  } else if (req.user.role === "recipient") {
    const beneficiary = await Beneficiary.findOne({ user: req.user._id }).select("_id");
    filter = beneficiary ? { beneficiary: beneficiary._id } : { _id: null };
  }

  const collectionRequests = await CollectionRequest.find(filter)
    .populate({
      path: "donation",
      populate: [{ path: "location" }, { path: "items" }],
    })
    .populate("donor", "fullName email phone")
    .populate("beneficiary", "name type")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { collectionRequests } });
};

export const provideCollectionLocation = async (req, res) => {
  const collectionRequest = await CollectionRequest.findOne({
    _id: req.params.id,
    donor: req.user._id,
  });
  if (!collectionRequest) {
    throw httpError(404, "Collection request not found");
  }
  if (collectionRequest.status !== "accepted") {
    throw httpError(409, "Pickup location can only be shared after a partner accepts the request");
  }

  const [location, donation, beneficiary] = await Promise.all([
    Location.findOne({ _id: req.body.locationId, owner: req.user._id }),
    Donation.findById(collectionRequest.donation),
    Beneficiary.findById(collectionRequest.beneficiary).select("name user"),
  ]);
  if (!location) {
    throw httpError(404, "Pickup location not found");
  }
  if (!donation || !beneficiary) {
    throw httpError(404, "The collection request is missing its donation or partner");
  }

  const previousLocation = donation.location;
  donation.location = location._id;
  await donation.save();

  let notificationEventId;
  try {
    const address = [
      location.addressLine1,
      location.addressLine2,
      location.city,
      location.state,
      location.postalCode,
    ]
      .filter(Boolean)
      .join(", ");
    notificationEventId = await createNotificationBatch([
      {
        recipient: beneficiary.user,
        type: "collection_update",
        title: "Pickup location shared",
        message: `${req.user.fullName} shared the pickup location for the donation: ${address}.`,
        resourceType: "donation",
        resourceId: donation._id,
      },
    ]);
  } catch (error) {
    donation.location = previousLocation;
    const rollbackResults = await Promise.allSettled([
      donation.save(),
      deleteNotificationBatch(notificationEventId),
    ]);
    const rollbackErrors = rollbackResults
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason);
    if (rollbackErrors.length > 0) {
      throw new AggregateError(
        [error, ...rollbackErrors],
        "Pickup location update failed and rollback was incomplete",
      );
    }
    throw error;
  }

  const updatedRequest = await CollectionRequest.findById(collectionRequest._id)
    .populate({
      path: "donation",
      populate: [{ path: "location" }, { path: "items" }],
    })
    .populate("donor", "fullName email phone")
    .populate("beneficiary", "name type");
  res.json({ success: true, data: { collectionRequest: updatedRequest } });
};

const allowedTransitions = {
  requested: ["accepted", "cancelled", "declined"],
  accepted: ["scheduled", "cancelled"],
  scheduled: ["collected", "cancelled"],
  collected: ["received"],
  received: ["completed"],
  completed: [],
  cancelled: [],
};

const statusTimestamps = {
  accepted: "acceptedAt",
  collected: "collectedAt",
  received: "receivedAt",
  completed: "completedAt",
  cancelled: "cancelledAt",
  declined: "declinedAt",
};

export const updateCollectionStatus = async (req, res) => {
  const collectionRequest = await CollectionRequest.findById(req.params.id);
  if (!collectionRequest) {
    throw httpError(404, "Collection request not found");
  }

  const isAdmin = req.user.role === "admin";
  const isDonor = collectionRequest.donor.equals(req.user._id);
  let isBeneficiaryUser = false;
  if (req.user.role === "recipient") {
    isBeneficiaryUser = Boolean(
      await Beneficiary.exists({
        _id: collectionRequest.beneficiary,
        user: req.user._id,
        verificationStatus: "verified",
        isActive: true,
      }),
    );
  }

  if (!isAdmin && !isDonor && !isBeneficiaryUser) {
    throw httpError(404, "Collection request not found");
  }

  const { status } = req.body;
  const canCancel = status === "cancelled" && (isAdmin || isDonor);
  const canAdvance = isAdmin || isBeneficiaryUser;
  const isReschedule =
    status === "scheduled" &&
    collectionRequest.status === "scheduled" &&
    (isAdmin || isBeneficiaryUser);
  if (
    (!allowedTransitions[collectionRequest.status].includes(status) && !isReschedule) ||
    (!canCancel && !canAdvance)
  ) {
    throw httpError(400, "This collection status transition is not allowed");
  }
  if (
    status === "scheduled" &&
    !(await Donation.exists({
      _id: collectionRequest.donation,
      location: { $exists: true, $ne: null },
    }))
  ) {
    throw httpError(409, "The donor must share a pickup location before scheduling collection");
  }

  const beneficiary = await Beneficiary.findById(collectionRequest.beneficiary)
    .select("name user");
  const previousStatus = collectionRequest.status;
  const previousDate = collectionRequest.scheduledDate;
  const previousTimeSlot = collectionRequest.timeSlot;
  const previousNote = collectionRequest.statusNote;
  const timestampField = statusTimestamps[status];
  const previousTimestamp = timestampField
    ? collectionRequest[timestampField]
    : undefined;
  const statusNote = req.body.statusNote?.trim();
  collectionRequest.status = status;
  collectionRequest.statusNote = statusNote;
  if (status === "scheduled") {
    collectionRequest.scheduledDate = req.body.scheduledDate;
    if (req.body.timeSlot) {
      collectionRequest.timeSlot = req.body.timeSlot;
    }
  }
  if (timestampField) {
    collectionRequest[timestampField] = new Date();
  }

  const statusLabel = status.replace(/_/g, " ");
  const partnerName = beneficiary?.name || "your community partner";
  const donorMessage = status === "declined"
    ? `${beneficiary?.name || "Your community partner"} declined your donation request. Reason: ${statusNote}`.slice(0, 500)
    : status === "scheduled"
      ? `Your doorstep collection with ${partnerName} is ${previousStatus === "scheduled" ? "rescheduled" : "scheduled"} for ${collectionRequest.scheduledDate.toISOString().slice(0, 10)} (${collectionRequest.timeSlot}).`
      : `Your doorstep collection with ${partnerName} is now ${statusLabel}.`;
  const notificationDrafts = [
    {
      recipient: collectionRequest.donor,
      message: donorMessage,
    },
    beneficiary && {
      recipient: beneficiary.user,
      message: `A donor's collection request for ${beneficiary.name} is now ${statusLabel}.`,
    },
  ]
    .filter(
      (notification) =>
        notification &&
        notification.recipient.toString() !== req.user._id.toString(),
    )
    .map(({ recipient, message }) => ({
      recipient,
      type: "collection_update",
      title: "Donation collection update",
      message,
      resourceType: "donation",
      resourceId: collectionRequest.donation,
    }));

  let notificationEventId;
  try {
    await collectionRequest.save();
    const result = await Donation.updateOne(
      { _id: collectionRequest.donation },
      { $set: { status } },
    );
    if (result.matchedCount !== 1) {
      throw httpError(500, "The donation linked to this collection request is missing");
    }
    notificationEventId = await createNotificationBatch(notificationDrafts);
  } catch (error) {
    collectionRequest.status = previousStatus;
    collectionRequest.scheduledDate = previousDate;
    collectionRequest.timeSlot = previousTimeSlot;
    collectionRequest.statusNote = previousNote;
    if (timestampField) {
      collectionRequest[timestampField] = previousTimestamp;
    }
    const rollbackResults = await Promise.allSettled([
      collectionRequest.save(),
      Donation.updateOne(
        { _id: collectionRequest.donation },
        { $set: { status: previousStatus } },
      ),
      deleteNotificationBatch(notificationEventId),
    ]);
    const rollbackErrors = rollbackResults
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason);
    if (rollbackErrors.length > 0) {
      throw new AggregateError(
        [error, ...rollbackErrors],
        "Collection status update failed and could not be rolled back",
      );
    }
    throw error;
  }

  res.json({ success: true, data: { collectionRequest } });
};
