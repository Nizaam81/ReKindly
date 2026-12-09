import assert from "node:assert/strict";
import { test } from "node:test";
import { login } from "../controllers/authController.js";

test("login controller rejects invalid form data before looking up a user", async () => {
  let statusCode;
  let responseBody;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
    },
  };

  await login({ body: { email: "invalid", password: "" } }, res);

  assert.equal(statusCode, 400);
  assert.deepEqual(responseBody, {
    success: false,
    message: "Validation failed",
    errors: ["A valid email is required", "Password is required"],
  });
});
