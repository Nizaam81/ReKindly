import assert from "node:assert/strict";
import { test } from "node:test";
import { provideCollectionLocation, updateCollectionStatus } from "../controllers/donationController.js";
import Beneficiary from "../models/Beneficiary.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Donation from "../models/Donation.js";

test("donors cannot share a pickup location before partner acceptance", async () => {
  const originalFindOne = CollectionRequest.findOne;
  CollectionRequest.findOne = async () => ({ status: "requested" });

  try {
    await assert.rejects(
      provideCollectionLocation(
        { params: { id: "request-id" }, req: { _id: "donor-id" }, user: { _id: "donor-id" } },
        { json() {} },
      ),
      (error) => error.statusCode === 409,
    );
  } finally {
    CollectionRequest.findOne = originalFindOne;
  }
});

test("partners cannot schedule collection before a pickup location is shared", async () => {
  const originalRequestFindById = CollectionRequest.findById;
  const originalBeneficiaryExists = Beneficiary.exists;
  const originalDonationExists = Donation.exists;
  CollectionRequest.findById = async () => ({
    _id: "request-id",
    donation: "donation-id",
    beneficiary: "beneficiary-id",
    donor: { equals: () => false },
    status: "accepted",
  });
  Beneficiary.exists = async () => true;
  Donation.exists = async () => null;

  try {
    await assert.rejects(
      updateCollectionStatus(
        {
          params: { id: "request-id" },
          body: { status: "scheduled" },
          user: { _id: "partner-user-id", role: "recipient" },
        },
        { json() {} },
      ),
      (error) => error.statusCode === 409,
    );
  } finally {
    CollectionRequest.findById = originalRequestFindById;
    Beneficiary.exists = originalBeneficiaryExists;
    Donation.exists = originalDonationExists;
  }
});
