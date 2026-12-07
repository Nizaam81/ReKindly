import mongoose from "mongoose";
import Notification from "../models/Notification.js";

export const createNotificationBatch = async (notifications) => {
  if (notifications.length === 0) {
    return null;
  }

  const eventId = new mongoose.Types.ObjectId().toString();
  try {
    await Notification.insertMany(
      notifications.map((notification) => ({ ...notification, eventId })),
    );
  } catch (error) {
    try {
      await Notification.deleteMany({ eventId });
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Notification creation failed and partial notifications could not be removed",
      );
    }
    throw error;
  }

  return eventId;
};

export const deleteNotificationBatch = async (eventId) => {
  if (eventId) {
    await Notification.deleteMany({ eventId });
  }
};
