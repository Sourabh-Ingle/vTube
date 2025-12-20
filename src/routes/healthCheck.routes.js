import { Router } from "express";
import { healthCheckController } from "../controllers/healthCheck.controllers.js";

const router = Router();

router.get("/", healthCheckController);


export default router;