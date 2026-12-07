import { Router } from "express";
import { getPublicImpact } from "../controllers/impactController.js";

const router = Router();

router.get("/", getPublicImpact);

export default router;
