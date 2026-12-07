import jwt from "jsonwebtoken";

const issuer = "reuseconnect-api";
const audience = "reuseconnect-web";
const tokenLifetimeSeconds = 7 * 24 * 60 * 60;

export const assertJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 bytes");
  }
  return secret;
};

export const createAccessToken = (userId, sessionId) =>
  jwt.sign({}, assertJwtSecret(), {
    algorithm: "HS256",
    audience,
    expiresIn: tokenLifetimeSeconds,
    issuer,
    jwtid: sessionId,
    subject: userId,
  });

export const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, assertJwtSecret(), {
    algorithms: ["HS256"],
    audience,
    issuer,
  });

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.jti !== "string"
  ) {
    throw new jwt.JsonWebTokenError("Invalid token claims");
  }

  return payload;
};
