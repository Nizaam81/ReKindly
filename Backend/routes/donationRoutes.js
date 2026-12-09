import { Router } from "express";
import {
  createDonation,
  getDonation,
  listCollectionRequests,
  listDonations,
  provideCollectionLocation,
  submitDonationReview,
  updateCollectionStatus,
} from "../controllers/donationController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import {
  validateCollectionUpdate,
  validateCollectionLocation,
  validateDonation,
  validateDonationReview,
} from "../validations/apiValidators.js";

const router = Router();

router.use(requireAuth);
router.post(
  "/",
  requireRole("donor"),
  validate(validateDonation),
  createDonation,
);
router.get("/", listDonations);
router.get("/collections", listCollectionRequests);
router.patch(
  "/collections/:id/location",
  requireRole("donor"),
  validateObjectId("id"),
  validate(validateCollectionLocation),
  provideCollectionLocation,
);
router.patch(
  "/collections/:id/status",
  validateObjectId("id"),
  validate(validateCollectionUpdate),
  updateCollectionStatus,
);
router.post(
  "/:id/review",
  requireRole("donor"),
  validateObjectId("id"),
  validate(validateDonationReview),
  submitDonationReview,
);
router.get("/:id", validateObjectId("id"), getDonation);

export default router;
