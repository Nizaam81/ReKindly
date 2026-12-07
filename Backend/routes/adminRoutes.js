import { Router } from "express";
import {
  getDashboardSummary,
  listAdminBeneficiaries,
} from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", getDashboardSummary);
router.get("/beneficiaries", listAdminBeneficiaries);

export default router;
