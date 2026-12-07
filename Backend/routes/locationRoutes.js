import { Router } from "express";
import {
  createLocation,
  deleteLocation,
  listLocations,
  setDefaultLocation,
} from "../controllers/locationController.js";
import { requireAuth } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { validateLocation } from "../validations/apiValidators.js";

const router = Router();

router.use(requireAuth);
router.get("/", listLocations);
router.post("/", validate(validateLocation), createLocation);
router.patch("/:id/default", validateObjectId("id"), setDefaultLocation);
router.delete("/:id", validateObjectId("id"), deleteLocation);

export default router;
