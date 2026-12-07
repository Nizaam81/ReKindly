import { createHash } from "node:crypto";
import AuthSession from "../models/AuthSession.js";
import httpError from "../utils/httpError.js";

export const requireAuth = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer ([a-f\d]{64})$/i);

  if (!match) {
    return next(httpError(401, "Authentication required"));
  }

  const tokenHash = createHash("sha256").update(match[1]).digest("hex");
  const session = await AuthSession.findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  }).populate("user");

  if (!session || !session.user || !session.user.isActive) {
    return next(httpError(401, "Session is invalid or expired"));
  }

  req.user = session.user;
  req.authSession = session;
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(httpError(403, "You do not have permission to perform this action"));
  }

  next();
};
