import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "../app.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("serves the root route and returns JSON for API errors", async () => {
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200);
  assert.equal(await home.text(), "Hello World!");

  const missingRoute = await fetch(`${baseUrl}/missing`);
  assert.equal(missingRoute.status, 404);
  assert.deepEqual(await missingRoute.json(), {
    success: false,
    message: "Route not found: GET /missing",
  });

  const malformedJson = await fetch(baseUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  assert.equal(malformedJson.status, 400);
  assert.equal((await malformedJson.json()).success, false);
});

test("validates account input and protects authenticated endpoints", async () => {
  const invalidRegistration = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "not-an-email", password: "short" }),
  });
  assert.equal(invalidRegistration.status, 400);
  const validationBody = await invalidRegistration.json();
  assert.equal(validationBody.success, false);
  assert.ok(validationBody.errors.length >= 3);

  const protectedRoute = await fetch(`${baseUrl}/api/v1/donations`);
  assert.equal(protectedRoute.status, 401);
  assert.deepEqual(await protectedRoute.json(), {
    success: false,
    message: "Authentication required",
  });

  for (const path of [
    "/api/v1/admin/dashboard",
    "/api/v1/admin/beneficiaries",
    "/api/v1/admin/categories",
    "/api/v1/admin/complaints",
    "/api/v1/complaints",
    "/api/v1/beneficiaries/me",
    "/api/v1/locations/507f1f77bcf86cd799439011/default",
    "/api/v1/donations/507f1f77bcf86cd799439011/review",
    "/api/v1/notifications",
    "/api/v1/notifications/read-all",
    "/api/v1/notifications/507f1f77bcf86cd799439011/read",
  ]) {
    const adminRoute = await fetch(`${baseUrl}${path}`);
    assert.equal(adminRoute.status, 401);
    assert.deepEqual(await adminRoute.json(), {
      success: false,
      message: "Authentication required",
    });
  }

  const unauthenticatedProfileUpdate = await fetch(`${baseUrl}/api/v1/auth/profile`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ fullName: "Sample User" }),
  });
  assert.equal(unauthenticatedProfileUpdate.status, 401);
});
