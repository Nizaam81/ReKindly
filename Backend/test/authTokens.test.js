import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  createAccessToken,
  verifyAccessToken,
} from "../utils/authTokens.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const originalJwtSecret = process.env.JWT_SECRET;
const testJwtSecret = "test-only-jwt-secret-with-at-least-32-bytes";

before(() => {
  process.env.JWT_SECRET = testJwtSecret;
});

after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

test("issues short-lived JWTs containing the user and session identifiers", () => {
  const token = createAccessToken("user-123", "session-456");
  const claims = verifyAccessToken(token);

  assert.equal(claims.sub, "user-123");
  assert.equal(claims.jti, "session-456");
  assert.equal(claims.exp - claims.iat, 7 * 24 * 60 * 60);
});

test("rejects tampered JWTs before looking up a database session", async () => {
  const token = createAccessToken("user-123", "session-456");
  const [header, payload, signature] = token.split(".");
  const changedSignature = `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
  let receivedError;

  await requireAuth(
    { get: () => `Bearer ${header}.${payload}.${changedSignature}` },
    {},
    (error) => {
      receivedError = error;
    },
  );

  assert.equal(receivedError.statusCode, 401);
  assert.equal(receivedError.message, "Session is invalid or expired");
});

test("denies role-restricted requests when the user's role does not match", () => {
  let receivedError;
  requireRole("admin")({ user: { role: "donor" } }, {}, (error) => {
    receivedError = error;
  });

  assert.equal(receivedError.statusCode, 403);
});
