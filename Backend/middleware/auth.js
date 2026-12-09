import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import AuthSession from "../models/AuthSession.js";
import { verifyAccessToken } from "../utils/authTokens.js";
import httpError from "../utils/httpError.js";

export const requireAuth = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return next(httpError(401, "Authentication required"));
  }

  let claims;
  try {
    claims = verifyAccessToken(match[1]);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next(httpError(401, "Session is invalid or expired"));
    }
    return next(error);
  }

  const tokenHash = createHash("sha256").update(match[1]).digest("hex");
  const session = await AuthSession.findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  }).populate("user");

  if (
    !session ||
    !session.user ||
    !session.user.isActive ||
    session.user.id !== claims.sub
  ) {
    return next(httpError(401, "Session is invalid or expired"));
  }

  req.user = session.user;
  req.authSession = session;
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  const isAllowedRole = req.user && roles.includes(req.user.role);
  const adminFlagIsValid =
    req.user?.role !== "admin" || !roles.includes("admin") || req.user.isAdmin === true;
  if (!isAllowedRole || !adminFlagIsValid) {
    return next(httpError(403, "You do not have permission to perform this action"));
  }

  next();
};
