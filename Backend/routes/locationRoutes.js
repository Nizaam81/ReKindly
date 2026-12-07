import { Router } from "express";
import {
  createLocation,
  deleteLocation,
  listLocations,
} from "../controllers/locationController.js";
import { requireAuth } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { validateLocation } from "../validations/apiValidators.js";

const router = Router();

router.use(requireAuth);
router.get("/", listLocations);
router.post("/", validate(validateLocation), createLocation);
router.delete("/:id", validateObjectId("id"), deleteLocation);

export default router;
