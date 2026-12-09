import "dotenv/config";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import Beneficiary from "../models/Beneficiary.js";
import Category from "../models/Category.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Donation from "../models/Donation.js";
import Item from "../models/Item.js";
import Location from "../models/Location.js";
import User from "../models/User.js";
import connectDB from "../config/connectDB.js";
import { hashPassword } from "../utils/passwords.js";

const upsertSampleUser = async ({ email, fullName, role, phone }) => {
  const passwordHash = await hashPassword(randomBytes(32).toString("hex"));
  return User.findOneAndUpdate(
    { email },
    {
      $set: { fullName, role, phone, isActive: true },
      $setOnInsert: { email, passwordHash },
    },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
};

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) {
    console.info("Admin not seeded; set ADMIN_EMAIL and ADMIN_PASSWORD to create one.");
    return;
  }
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
  }
  if (email.toLowerCase().startsWith("sample.")) {
    throw new Error("ADMIN_EMAIL must not use a sample account address.");
  }

  const existingAdmin = await User.findOne({ email: email.toLowerCase() });
  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      throw new Error("ADMIN_EMAIL already belongs to a non-admin account.");
    }
    if (!existingAdmin.isAdmin) {
      existingAdmin.isAdmin = true;
      await existingAdmin.save();
    }
    console.info("Configured admin account already exists; its password was not changed.");
    return;
  }

  await User.create({
    fullName: process.env.ADMIN_NAME || "Rekindly Admin",
    email,
    role: "admin",
    isAdmin: true,
    passwordHash: await hashPassword(password),
  });
  console.info("Admin account created.");
};

const seedCategories = async () => {
  const defaults = [
    {
      name: "Clothing",
      slug: "clothes",
      itemTypes: [
        "Adult jackets",
        "Shirts",
        "Trousers",
        "Dresses",
        "Childrenswear",
        "Other clothing",
      ],
    },
    {
      name: "Household",
      slug: "household",
      itemTypes: [
        "Kitchen utensils",
        "Bedding",
        "Furniture",
        "Books",
        "Home decor",
        "Other household items",
      ],
    },
  ];

  await Promise.all(
    defaults.map(({ slug, ...category }) =>
      Category.findOneAndUpdate(
        { slug },
        { $setOnInsert: { slug, ...category } },
        {
          returnDocument: "after",
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        },
      ),
    ),
  );
};

const seed = async () => {
  await connectDB();
  await seedAdmin();
  await seedCategories();

  const donor = await upsertSampleUser({
    email: "sample.donor@reuseconnect.test",
    fullName: "Sample Donor",
    role: "donor",
    phone: "+1-555-0101",
  });
  const recipient = await upsertSampleUser({
    email: "sample.recipient@reuseconnect.test",
    fullName: "Sample Recipient",
    role: "recipient",
    phone: "+1-555-0102",
  });
  const beneficiary = await Beneficiary.findOneAndUpdate(
    { user: recipient._id },
    {
      $set: {
        name: "Community Reuse Center",
        type: "ngo",
        contactName: recipient.fullName,
        email: recipient.email,
        phone: recipient.phone,
        description: "Sample verified organization for local development.",
        verificationStatus: "verified",
        isActive: true,
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true },
  );
  const location = await Location.findOneAndUpdate(
    { owner: donor._id, label: "Sample pickup address" },
    {
      $set: {
        addressLine1: "100 Example Street",
        city: "Example City",
        state: "Example State",
        postalCode: "00000",
        country: "Example Country",
        isDefault: true,
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true },
  );
  const donation = await Donation.findOneAndUpdate(
    { donor: donor._id, notes: "Seeded sample donation" },
    {
      $set: {
        beneficiary: beneficiary._id,
        location: location._id,
        status: "requested",
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true },
  );
  const itemData = [
    {
      category: "clothes",
      itemType: "Adult jackets",
      quantity: 4,
      condition: "good",
      description: "Clean winter jackets in reusable condition.",
    },
    {
      category: "household",
      itemType: "Kitchen utensils",
      quantity: 8,
      condition: "gently_used",
      description: "Clean, usable kitchen utensils.",
    },
  ];
  const items = await Promise.all(
    itemData.map((item) =>
      Item.findOneAndUpdate(
        { donation: donation._id, itemType: item.itemType },
        { $set: item },
        { returnDocument: "after", upsert: true, runValidators: true },
      ),
    ),
  );
  donation.items = items.map((item) => item._id);
  await donation.save();

  await CollectionRequest.findOneAndUpdate(
    { donation: donation._id },
    {
      $set: {
        donor: donor._id,
        beneficiary: beneficiary._id,
        preferredDate: new Date("2035-01-15T10:00:00.000Z"),
        timeSlot: "morning",
        status: "requested",
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true },
  );

  console.info("Sample categories, donor, verified beneficiary, location, donation, and collection seeded.");
};

const run = async () => {
  try {
    await seed();
  } catch (error) {
    console.error("Sample data seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
