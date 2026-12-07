import Beneficiary from "../models/Beneficiary.js";
import Donation from "../models/Donation.js";
import Item from "../models/Item.js";

export const getPublicImpact = async (_req, res) => {
  const [verifiedPartnerCount, completedDonationCount, itemTotals] =
    await Promise.all([
      Beneficiary.countDocuments({
        verificationStatus: "verified",
        isActive: true,
      }),
      Donation.countDocuments({ status: "completed" }),
      Donation.aggregate([
        { $match: { status: "completed" } },
        { $unwind: "$items" },
        {
          $lookup: {
            from: Item.collection.name,
            localField: "items",
            foreignField: "_id",
            as: "item",
          },
        },
        { $unwind: "$item" },
        { $group: { _id: null, itemsReused: { $sum: "$item.quantity" } } },
      ]),
    ]);

  res.json({
    success: true,
    data: {
      impact: {
        verifiedPartnerCount,
        completedDonationCount,
        itemsReused: itemTotals[0]?.itemsReused || 0,
      },
    },
  });
};
