import { Router } from "express";
import {
  getDashboardSummary,
  listAdminBeneficiaries,
} from "../controllers/adminController.js";
import {
  createCategory,
  listAdminCategories,
  updateCategory,
} from "../controllers/categoryController.js";
import {
  listAdminComplaints,
  reviewComplaint,
} from "../controllers/complaintController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import {
  validateCategory,
  validateCategoryUpdate,
  validateComplaintReview,
} from "../validations/apiValidators.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", getDashboardSummary);
router.get("/beneficiaries", listAdminBeneficiaries);
router.get("/categories", listAdminCategories);
router.post("/categories", validate(validateCategory), createCategory);
router.patch(
  "/categories/:id",
  validateObjectId("id"),
  validate(validateCategoryUpdate),
  updateCategory,
);
router.get("/complaints", listAdminComplaints);
router.patch(
  "/complaints/:id",
  validateObjectId("id"),
  validate(validateComplaintReview),
  reviewComplaint,
);

export default router;
