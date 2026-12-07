import Beneficiary from "../models/Beneficiary.js";
import httpError from "../utils/httpError.js";

export const onboardBeneficiary = async (req, res) => {
  const existing = await Beneficiary.exists({ user: req.user._id });
  if (existing) {
    throw httpError(409, "A beneficiary profile already exists for this account");
  }

  const beneficiary = await Beneficiary.create({
    ...req.body,
    user: req.user._id,
    verificationStatus: "pending",
  });
  res.status(201).json({ success: true, data: { beneficiary } });
};

export const listVerifiedBeneficiaries = async (req, res) => {
  const beneficiaries = await Beneficiary.find({
    verificationStatus: "verified",
    isActive: true,
  })
    .select("name type description verificationStatus")
    .sort({ name: 1 });
  res.json({ success: true, data: { beneficiaries } });
};

export const getMyBeneficiary = async (req, res) => {
  const beneficiary = await Beneficiary.findOne({ user: req.user._id });
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  res.json({ success: true, data: { beneficiary } });
};

export const reviewBeneficiary = async (req, res) => {
  const { status, note } = req.body;
  if (!["verified", "rejected"].includes(status)) {
    throw httpError(400, "Status must be verified or rejected");
  }
  if (note !== undefined && typeof note !== "string") {
    throw httpError(400, "Verification note must be a string");
  }

  const beneficiary = await Beneficiary.findByIdAndUpdate(
    req.params.id,
    {
      verificationStatus: status,
      verificationNote: note,
    },
    { returnDocument: "after", runValidators: true },
  );
  if (!beneficiary) {
    throw httpError(404, "Beneficiary profile not found");
  }

  res.json({ success: true, data: { beneficiary } });
};
