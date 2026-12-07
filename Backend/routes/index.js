import { Router } from "express";
import authRoutes from "./authRoutes.js";
import adminRoutes from "./adminRoutes.js";
import beneficiaryRoutes from "./beneficiaryRoutes.js";
import donationRoutes from "./donationRoutes.js";
import locationRoutes from "./locationRoutes.js";

const router = Router();

router.get("/", (req, res) => {
  res.send("Hello World!");
});

router.use("/api/v1/auth", authRoutes);
router.use("/api/v1/admin", adminRoutes);
router.use("/api/v1/beneficiaries", beneficiaryRoutes);
router.use("/api/v1/locations", locationRoutes);
router.use("/api/v1/donations", donationRoutes);

export default router;
