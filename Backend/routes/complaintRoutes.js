import { Router } from "express";
import {
  createComplaint,
  listMyComplaints,
} from "../controllers/complaintController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { validateComplaint } from "../validations/apiValidators.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("donor", "recipient"), listMyComplaints);
router.post(
  "/",
  requireRole("donor", "recipient"),
  validate(validateComplaint),
  createComplaint,
);

export default router;
