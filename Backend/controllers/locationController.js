import Location from "../models/Location.js";
import Donation from "../models/Donation.js";
import httpError from "../utils/httpError.js";

export const createLocation = async (req, res) => {
  const location = await Location.create({
    ...req.body,
    owner: req.user._id,
  });

  if (location.isDefault) {
    await Location.updateMany(
      { owner: req.user._id, _id: { $ne: location._id } },
      { $set: { isDefault: false } },
    );
  }

  res.status(201).json({ success: true, data: { location } });
};

export const listLocations = async (req, res) => {
  const locations = await Location.find({ owner: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });
  res.json({ success: true, data: { locations } });
};

export const deleteLocation = async (req, res) => {
  const location = await Location.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!location) {
    throw httpError(404, "Location not found");
  }
  if (await Donation.exists({ location: location._id })) {
    throw httpError(409, "A pickup location used in donation history cannot be deleted");
  }

  await location.deleteOne();
  res.json({ success: true, message: "Location deleted" });
};
