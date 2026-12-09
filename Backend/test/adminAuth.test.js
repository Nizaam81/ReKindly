import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import AuthSession from "../models/AuthSession.js";
import User from "../models/User.js";
import { adminLogin, login } from "../controllers/authController.js";
import { requireRole } from "../middleware/auth.js";
import { hashPassword } from "../utils/passwords.js";

const originalJwtSecret = process.env.JWT_SECRET;
const testJwtSecret = "test-only-admin-jwt-secret-with-32-bytes";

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

const mockLoginModels = (user) => {
  const originalFindOne = User.findOne;
  const originalCreateSession = AuthSession.create;
  let sessionCreated = false;
  User.findOne = () => ({ select: async () => user });
  AuthSession.create = async () => {
    sessionCreated = true;
  };
  return {
    sessionCreated: () => sessionCreated,
    restore: () => {
      User.findOne = originalFindOne;
      AuthSession.create = originalCreateSession;
    },
  };
};

const validCredentials = {
  email: "admin@example.test",
  password: "A-secure-password-123",
};

test("admin login only issues a session to explicitly enabled admin accounts", async () => {
  const account = {
    _id: "507f1f77bcf86cd799439011",
    id: "507f1f77bcf86cd799439011",
    fullName: "Platform Admin",
    email: validCredentials.email,
    role: "admin",
    isAdmin: true,
    isActive: true,
    passwordHash: await hashPassword(validCredentials.password),
  };
  const mocks = mockLoginModels(account);
  let responseBody;

  try {
    await adminLogin(
      { body: validCredentials },
      { json: (body) => { responseBody = body; } },
    );
  } finally {
    mocks.restore();
  }

  assert.equal(mocks.sessionCreated(), true);
  assert.equal(responseBody.data.user.role, "admin");
  assert.equal(responseBody.data.user.isAdmin, true);
  assert.ok(responseBody.data.token);
});

test("admin login refuses regular users and admin accounts missing the admin flag", async () => {
  for (const account of [
    { role: "donor", isAdmin: false },
    { role: "admin", isAdmin: false },
  ]) {
    const mocks = mockLoginModels({
      ...account,
      _id: "507f1f77bcf86cd799439011",
      id: "507f1f77bcf86cd799439011",
      fullName: "Test Account",
      email: validCredentials.email,
      isActive: true,
      passwordHash: await hashPassword(validCredentials.password),
    });

    try {
      await assert.rejects(
        adminLogin({ body: validCredentials }, { json() {} }),
        { statusCode: 403 },
      );
      assert.equal(mocks.sessionCreated(), false);
    } finally {
      mocks.restore();
    }
  }
});

test("regular login refuses accounts provisioned as administrators", async () => {
  const mocks = mockLoginModels({
    _id: "507f1f77bcf86cd799439011",
    id: "507f1f77bcf86cd799439011",
    fullName: "Platform Admin",
    email: validCredentials.email,
    role: "admin",
    isAdmin: true,
    isActive: true,
    passwordHash: await hashPassword(validCredentials.password),
  });

  try {
    await assert.rejects(
      login({ body: validCredentials }, { json() {} }),
      { statusCode: 403 },
    );
    assert.equal(mocks.sessionCreated(), false);
  } finally {
    mocks.restore();
  }
});

test("admin-only routes require both the admin role and explicit admin flag", () => {
  let receivedError;
  requireRole("admin")({ user: { role: "admin", isAdmin: false } }, {}, (error) => {
    receivedError = error;
  });
  assert.equal(receivedError.statusCode, 403);

  let nextCalled = false;
  requireRole("admin")(
    { user: { role: "admin", isAdmin: true } },
    {},
    (error) => {
      assert.equal(error, undefined);
      nextCalled = true;
    },
  );
  assert.equal(nextCalled, true);
});
