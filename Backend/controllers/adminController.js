import Beneficiary from "../models/Beneficiary.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Donation from "../models/Donation.js";
import User from "../models/User.js";

export const getDashboardSummary = async (_req, res) => {
  const [
    donorCount,
    partnerCount,
    pendingPartnerCount,
    donationCount,
    collectedDonationCount,
    distributedDonationCount,
    donorActivity,
    collectionTime,
    satisfaction,
  ] = await Promise.all([
    User.countDocuments({ role: "donor", isActive: true }),
    Beneficiary.countDocuments({ isActive: true }),
    Beneficiary.countDocuments({
      isActive: true,
      verificationStatus: "pending",
    }),
    Donation.countDocuments(),
    Donation.countDocuments({
      status: { $in: ["collected", "received", "completed"] },
    }),
    Donation.countDocuments({ status: "completed" }),
    Donation.aggregate([
      { $match: { status: { $nin: ["cancelled", "declined"] } } },
      { $group: { _id: "$donor", donationCount: { $sum: 1 } } },
      {
        $group: {
          _id: null,
          donorsWithDonations: { $sum: 1 },
          repeatDonors: {
            $sum: { $cond: [{ $gt: ["$donationCount", 1] }, 1, 0] },
          },
        },
      },
    ]),
    CollectionRequest.aggregate([
      {
        $match: {
          collectedAt: { $type: "date" },
          $expr: { $gte: ["$collectedAt", "$createdAt"] },
        },
      },
      {
        $group: {
          _id: null,
          averageMilliseconds: {
            $avg: { $subtract: ["$collectedAt", "$createdAt"] },
          },
        },
      },
    ]),
    Donation.aggregate([
      {
        $match: {
          status: "completed",
          "review.rating": { $gte: 1 },
        },
      },
      {
        $group: {
          _id: null,
          ratingCount: { $sum: 1 },
          averageRating: { $avg: "$review.rating" },
        },
      },
    ]),
  ]);

  const donorTotals = donorActivity[0];
  const repeatDonorRate = donorTotals
    ? Math.round(
        (donorTotals.repeatDonors / donorTotals.donorsWithDonations) * 1000,
      ) / 10
    : 0;
  const averageCollectionTimeHours = collectionTime[0]
    ? Math.round((collectionTime[0].averageMilliseconds / 3_600_000) * 10) / 10
    : null;
  const averageSatisfactionRating = satisfaction[0]
    ? Math.round(satisfaction[0].averageRating * 10) / 10
    : null;

  res.json({
    success: true,
    data: {
      summary: {
        donorCount,
        partnerCount,
        pendingPartnerCount,
        donationCount,
        collectedDonationCount,
        distributedDonationCount,
        repeatDonorRate,
        averageCollectionTimeHours,
        averageSatisfactionRating,
        satisfactionResponseCount: satisfaction[0]?.ratingCount || 0,
      },
    },
  });
};

export const listAdminBeneficiaries = async (_req, res) => {
  const beneficiaries = await Beneficiary.find({})
    .populate("user", "fullName email")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { beneficiaries } });
};
