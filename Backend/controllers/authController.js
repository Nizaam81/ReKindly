import { createHash, randomUUID } from "node:crypto";
import AuthSession from "../models/AuthSession.js";
import User from "../models/User.js";
import { createAccessToken } from "../utils/authTokens.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";
import httpError from "../utils/httpError.js";
import { validateLogin } from "../validations/apiValidators.js";

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

const publicUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isAdmin: user.isAdmin,
});

const createSession = async (user) => {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + sessionLifetimeMs);
  const token = createAccessToken(user.id, sessionId);
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await AuthSession.create({
    user: user._id,
    tokenHash,
    expiresAt,
  });

  return { token, expiresAt };
};

export const register = async (req, res) => {

  const passwordHash = await hashPassword(req.body.password);
  const user = await User.create({
    fullName: req.body.fullName,
    email: req.body.email,
    phone: req.body.phone,
    passwordHash,
    role: req.body.role || "donor",
  });

  try {
    const { token, expiresAt } = await createSession(user);
    res.status(201).json({
      success: true,
      data: { user: publicUser(user), token, expiresAt },
    });
  } catch (error) {
    try {
      await User.deleteOne({ _id: user._id });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Session creation failed and the new account could not be removed",
      );
    }
    throw error;
  }
};

const validateCredentials = (req, res) => {
  const errors = validateLogin(req.body || {});
  if (errors.length > 0) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
    return false;
  }

  return true;
};

const authenticateCredentials = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    throw httpError(401, "Email or password is incorrect");
  }
  return user;
};

const createLoginResponse = async (user, res) => {
  const { token, expiresAt } = await createSession(user);
  res.json({ success: true, data: { user: publicUser(user), token, expiresAt } });
};

export const login = async (req, res) => {
  if (!validateCredentials(req, res)) {
    return;
  }

  const user = await authenticateCredentials(req.body);
  if (user.role === "admin" || user.isAdmin) {
    throw httpError(403, "Use the administrator sign-in page");
  }

  await createLoginResponse(user, res);
};

export const adminLogin = async (req, res) => {
  if (!validateCredentials(req, res)) {
    return;
  }

  const user = await authenticateCredentials(req.body);
  console.log(user)

  if ( user.isAdmin !== true) {
    throw httpError(403, "Administrator access is not enabled for this account");
  }
  

  await createLoginResponse(user, res);
};

export const getCurrentUser = (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
};

export const updateMyProfile = async (req, res) => {
  req.user.fullName = req.body.fullName.trim();
  if (req.body.phone !== undefined) {
    req.user.phone = req.body.phone.trim();
  }
  await req.user.save();
  res.json({ success: true, data: { user: publicUser(req.user) } });
};

export const logout = async (req, res) => {
  await AuthSession.deleteOne({ _id: req.authSession._id });
  res.json({ success: true, message: "Signed out successfully" });
};
