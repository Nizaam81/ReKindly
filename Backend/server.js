import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/connectDB.js";
import { assertJwtSecret } from "./utils/authTokens.js";

const port = process.env.PORT || 5000;

try {
  assertJwtSecret();
  await connectDB();
  app.listen(port, () => {
    console.log(`ReuseConnect API listening on port ${port}`);
  });
} catch (error) {
  console.error("Application startup failed:", error);
  process.exitCode = 1;
}