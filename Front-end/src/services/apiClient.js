const baseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export const apiRequest = async (path, options = {}) => {
  const token =
    typeof window === "undefined"
      ? null
      : window.sessionStorage.getItem("reuseconnect_token");
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError("The server took too long to respond. Please try again.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
  const responseText = await response.text();
  let payload = {};

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      throw new ApiError("The server returned an invalid response", response.status);
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload.message || "The request could not be completed",
      response.status,
      payload.errors,
    );
  }

  return payload;
};

export const postJson = (path, body) =>
  apiRequest(path, { method: "POST", body: JSON.stringify(body) });

export const postForm = (path, body) =>
  apiRequest(path, { method: "POST", body });

export const patchJson = (path, body) =>
  apiRequest(path, { method: "PATCH", body: JSON.stringify(body) });

export const patchForm = (path, body) =>
  apiRequest(path, { method: "PATCH", body });
