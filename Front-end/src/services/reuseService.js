import { apiRequest, patchForm, patchJson, postForm, postJson } from "./apiClient.js";

export const listBeneficiaries = async () => {
  const response = await apiRequest("/beneficiaries");
  return response.data.beneficiaries;
};

export const getPublicImpact = async () => {
  const response = await apiRequest("/impact");
  return response.data.impact;
};

export const getBeneficiaryReviews = async (id) => {
  const response = await apiRequest(`/beneficiaries/${id}/reviews`);
  return response.data;
};

export const updateMyProfile = async (details) => {
  const response = await patchJson("/auth/profile", details);
  return response.data.user;
};

export const listCategories = async () => {
  const response = await apiRequest("/categories");
  return response.data.categories;
};

export const getAdminDashboard = async () => {
  const response = await apiRequest("/admin/dashboard");
  return response.data.summary;
};

export const listAdminBeneficiaries = async () => {
  const response = await apiRequest("/admin/beneficiaries");
  return response.data.beneficiaries;
};

export const listAdminCategories = async () => {
  const response = await apiRequest("/admin/categories");
  return response.data.categories;
};

export const listComplaints = async () => {
  const response = await apiRequest("/complaints");
  return response.data.complaints;
};

export const createComplaint = async (details) => {
  const response = await postJson("/complaints", details);
  return response.data.complaint;
};

export const listAdminComplaints = async () => {
  const response = await apiRequest("/admin/complaints");
  return response.data.complaints;
};

export const reviewComplaint = async (id, details) => {
  const response = await patchJson(`/admin/complaints/${id}`, details);
  return response.data.complaint;
};

export const createCategory = async (details) => {
  const response = await postJson("/admin/categories", details);
  return response.data.category;
};

export const updateCategory = async (id, details) => {
  const response = await patchJson(`/admin/categories/${id}`, details);
  return response.data.category;
};

export const deleteCategory = (id) =>
  apiRequest(`/admin/categories/${id}`, { method: "DELETE" });

export const reviewBeneficiary = async (id, details) => {
  const response = await patchJson(`/beneficiaries/${id}/verification`, details);
  return response.data.beneficiary;
};

export const listNotifications = async () => {
  const response = await apiRequest("/notifications");
  return response.data;
};

export const markNotificationRead = async (id) => {
  const response = await patchJson(`/notifications/${id}/read`, {});
  return response.data.notification;
};

export const markAllNotificationsRead = async () => {
  const response = await patchJson("/notifications/read-all", {});
  return response.data.modifiedCount;
};

export const getMyBeneficiary = async () => {
  const response = await apiRequest("/beneficiaries/me");
  return response.data.beneficiary;
};

const beneficiaryFormData = (details) => {
  const body = new FormData();
  Object.entries(details).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, value);
  });
  return body;
};

export const onboardBeneficiary = async (details) => {
  const response = await postForm(
    "/beneficiaries/onboarding",
    beneficiaryFormData(details),
  );
  return response.data.beneficiary;
};

export const getAdminBeneficiaryDocumentUrl = async (id) => {
  const response = await apiRequest(`/admin/beneficiaries/${id}/verification-document`);
  return response.data.url;
};

export const updateMyBeneficiary = async (details) => {
  const body = new FormData();
  Object.entries(details).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, value);
  });
  const response = await patchForm("/beneficiaries/me", body);
  return response.data;
};

export const listLocations = async () => {
  const response = await apiRequest("/locations");
  return response.data.locations;
};

export const createLocation = async (details) => {
  const response = await postJson("/locations", details);
  return response.data.location;
};

export const setDefaultLocation = async (id) => {
  const response = await patchJson(`/locations/${id}/default`, {});
  return response.data.location;
};

export const deleteLocation = async (id) => {
  const response = await apiRequest(`/locations/${id}`, { method: "DELETE" });
  return response;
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

export const provideCollectionLocation = async (id, locationId) => {
  const response = await patchJson(`/donations/collections/${id}/location`, { locationId });
  return response.data.collectionRequest;
};

export const submitDonationReview = async (id, details) => {
  const response = await postJson(`/donations/${id}/review`, details);
  return response.data.review;
};
