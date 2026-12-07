import assert from "node:assert/strict";
import { test } from "node:test";
import Beneficiary from "../models/Beneficiary.js";
import Donation from "../models/Donation.js";
import { getPublicImpact } from "../controllers/impactController.js";

test("public impact returns only completed donation and verified partner totals", async () => {
  const originalBeneficiaryCount = Beneficiary.countDocuments;
  const originalDonationCount = Donation.countDocuments;
  const originalDonationAggregate = Donation.aggregate;
  let beneficiaryFilter;
  let donationFilter;
  let itemPipeline;
  let responseBody;

  Beneficiary.countDocuments = async (filter) => {
    beneficiaryFilter = filter;
    return 3;
  };
  Donation.countDocuments = async (filter) => {
    donationFilter = filter;
    return 7;
  };
  Donation.aggregate = async (pipeline) => {
    itemPipeline = pipeline;
    return [{ itemsReused: 19 }];
  };

  try {
    await getPublicImpact({}, {
      json: (body) => {
        responseBody = body;
      },
    });
  } finally {
    Beneficiary.countDocuments = originalBeneficiaryCount;
    Donation.countDocuments = originalDonationCount;
    Donation.aggregate = originalDonationAggregate;
  }

  assert.deepEqual(beneficiaryFilter, {
    verificationStatus: "verified",
    isActive: true,
  });
  assert.deepEqual(donationFilter, { status: "completed" });
  assert.deepEqual(itemPipeline[0], { $match: { status: "completed" } });
  assert.deepEqual(responseBody, {
    success: true,
    data: {
      impact: {
        verifiedPartnerCount: 3,
        completedDonationCount: 7,
        itemsReused: 19,
      },
    },
  });
});
