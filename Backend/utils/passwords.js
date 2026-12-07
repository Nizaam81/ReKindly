import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(nodeScrypt);
const keyLength = 64;

export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, keyLength);
  return `scrypt$${salt}$${key.toString("hex")}`;
};

export const verifyPassword = async (password, encodedHash) => {
  const [algorithm, salt, keyHex] = encodedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !keyHex) {
    return false;
  }

  const expectedKey = Buffer.from(keyHex, "hex");
  if (expectedKey.length !== keyLength) {
    return false;
  }

  const actualKey = await scrypt(password, salt, keyLength);
  return timingSafeEqual(expectedKey, actualKey);
};
