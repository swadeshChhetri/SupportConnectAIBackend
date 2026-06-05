import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { tenantGuard } from "../../middlewares/tenant.guard.js";
import {
  getPlansController,
  getMySubscriptionController,
  upgradeSubscriptionController,
} from "./subscriptions.controller.js";

const router = Router();

// Public: list plans (can also be behind auth if you prefer)
router.get("/plans", getPlansController);

// Authenticated: current org subscription
router.get("/me", requireAuth, tenantGuard, getMySubscriptionController);

// Authenticated: upgrade/downgrade plan
router.post("/upgrade", requireAuth, tenantGuard, upgradeSubscriptionController);

export default router;
