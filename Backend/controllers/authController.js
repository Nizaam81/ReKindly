import { createHash, randomUUID } from "node:crypto";
import AuthSession from "../models/AuthSession.js";
import User from "../models/User.js";
import { createAccessToken } from "../utils/authTokens.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";
import httpError from "../utils/httpError.js";

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

const publicUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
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

export const login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select(
    "+passwordHash",
  );
  if (!user || !user.isActive || !(await verifyPassword(req.body.password, user.passwordHash))) {
    throw httpError(401, "Email or password is incorrect");
  }

  const { token, expiresAt } = await createSession(user);
  res.json({ success: true, data: { user: publicUser(user), token, expiresAt } });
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
