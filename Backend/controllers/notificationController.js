import Notification from "../models/Notification.js";
import httpError from "../utils/httpError.js";

export const listNotifications = async (req, res) => {
  const filter = { recipient: req.user._id };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);

  res.json({
    success: true,
    data: { notifications, unreadCount },
  });
};

export const markNotificationRead = async (req, res) => {
  const filter = { _id: req.params.id, recipient: req.user._id };
  let notification = await Notification.findOneAndUpdate(
    { ...filter, readAt: null },
    { $set: { readAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!notification) {
    notification = await Notification.findOne(filter);
  }
  if (!notification) {
    throw httpError(404, "Notification not found");
  }

  res.json({ success: true, data: { notification } });
};

export const markAllNotificationsRead = async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );

  res.json({
    success: true,
    data: { modifiedCount: result.modifiedCount },
  });
};
