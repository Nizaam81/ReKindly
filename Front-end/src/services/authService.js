import { apiRequest, postJson } from "./apiClient.js";

export const register = async (details) => {
  const response = await postJson("/auth/register", details);
  return response.data;
};

export const login = async (credentials) => {
  const response = await postJson("/auth/login", credentials);
  return response.data;
};

export const adminLogin = async (credentials) => {
  const response = await postJson("/auth/admin/login", credentials);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await apiRequest("/auth/me");
  return response.data;
};

export const logout = () => postJson("/auth/logout", {});
