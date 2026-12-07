import { apiRequest, patchJson, postJson } from "./apiClient.js";

export const listBeneficiaries = async () => {
  const response = await apiRequest("/beneficiaries");
  return response.data.beneficiaries;
};

export const getMyBeneficiary = async () => {
  const response = await apiRequest("/beneficiaries/me");
  return response.data.beneficiary;
};

export const onboardBeneficiary = async (details) => {
  const response = await postJson("/beneficiaries/onboarding", details);
  return response.data.beneficiary;
};

export const listLocations = async () => {
  const response = await apiRequest("/locations");
  return response.data.locations;
};

export const createLocation = async (details) => {
  const response = await postJson("/locations", details);
  return response.data.location;
};

export const listDonations = async () => {
  const response = await apiRequest("/donations");
  return response.data.donations;
};

export const createDonation = async (details) => {
  const response = await postJson("/donations", details);
  return response.data.donation;
};

export const listCollectionRequests = async () => {
  const response = await apiRequest("/donations/collections");
  return response.data.collectionRequests;
};

export const updateCollectionStatus = async (id, details) => {
  const response = await patchJson(`/donations/collections/${id}/status`, details);
  return response.data.collectionRequest;
};
