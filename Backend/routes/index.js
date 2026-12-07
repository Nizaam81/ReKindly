import { Router } from "express";
import authRoutes from "./authRoutes.js";
import adminRoutes from "./adminRoutes.js";
import beneficiaryRoutes from "./beneficiaryRoutes.js";
import categoryRoutes from "./categoryRoutes.js";
import complaintRoutes from "./complaintRoutes.js";
import donationRoutes from "./donationRoutes.js";
import impactRoutes from "./impactRoutes.js";
import locationRoutes from "./locationRoutes.js";
import notificationRoutes from "./notificationRoutes.js";

const router = Router();

router.get("/", (req, res) => {
  res.send("Hello World!");
});

router.use("/api/v1/auth", authRoutes);
router.use("/api/v1/admin", adminRoutes);
router.use("/api/v1/beneficiaries", beneficiaryRoutes);
router.use("/api/v1/categories", categoryRoutes);
router.use("/api/v1/complaints", complaintRoutes);
router.use("/api/v1/locations", locationRoutes);
router.use("/api/v1/donations", donationRoutes);
router.use("/api/v1/impact", impactRoutes);
router.use("/api/v1/notifications", notificationRoutes);

export default router;
