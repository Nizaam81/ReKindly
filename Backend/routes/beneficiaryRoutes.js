import { Router } from "express";
import {
  getMyBeneficiary,
  getBeneficiaryReviews,
  listVerifiedBeneficiaries,
  onboardBeneficiary,
  reviewBeneficiary,
  updateMyBeneficiary,
} from "../controllers/beneficiaryController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  parseBeneficiaryDocument,
  validateBeneficiaryDocument,
} from "../middleware/beneficiaryDocumentUpload.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import {
  validateBeneficiary,
  validateBeneficiaryReview,
} from "../validations/apiValidators.js";

const router = Router();

router.get("/", listVerifiedBeneficiaries);
router.get("/:id/reviews", validateObjectId("id"), getBeneficiaryReviews);
router.get("/me", requireAuth, requireRole("recipient"), getMyBeneficiary);
router.patch(
  "/me",
  requireAuth,
  requireRole("recipient"),
  parseBeneficiaryDocument,
  validateBeneficiaryDocument(),
  validate(validateBeneficiary),
  updateMyBeneficiary,
);
router.post(
  "/onboarding",
  requireAuth,
  requireRole("recipient"),
  parseBeneficiaryDocument,
  validateBeneficiaryDocument(true),
  validate(validateBeneficiary),
  onboardBeneficiary,
);
router.patch(
  "/:id/verification",
  requireAuth,
  requireRole("admin"),
  validateObjectId("id"),
  validate(validateBeneficiaryReview),
  reviewBeneficiary,
);

export default router;
