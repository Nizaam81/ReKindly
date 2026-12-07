import mongoose from "mongoose";

const connectDB = async () => {
  const connectionString = process.env.MONGODB_CONNECTION_STRING;

  if (!connectionString) {
    throw new Error("MONGODB_CONNECTION_STRING is not configured");
  }

  await mongoose.connect(connectionString);
  console.log("MongoDB connected successfully");
};

export default connectDB;