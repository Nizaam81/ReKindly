import { Router } from "express";
import {
  getCurrentUser,
  login,
  logout,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { validateLogin, validateRegistration } from "../validations/apiValidators.js";

const router = Router();

router.post("/register", validate(validateRegistration), register);
router.post("/login", validate(validateLogin), login);
router.get("/me", requireAuth, getCurrentUser);
router.post("/logout", requireAuth, logout);

export default router;
