import { Router } from "express";
import {
  adminLogin,
  getCurrentUser,
  login,
  logout,
  register,
  updateMyProfile,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  validateLogin,
  validateProfileUpdate,
  validateRegistration,
} from "../validations/apiValidators.js";

const router = Router();

router.post("/register", validate(validateRegistration), register);
router.post("/login", validate(validateLogin), login);
router.post("/admin/login", validate(validateLogin), adminLogin);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/profile", requireAuth, validate(validateProfileUpdate), updateMyProfile);
router.post("/logout", requireAuth, logout);

export default router;
