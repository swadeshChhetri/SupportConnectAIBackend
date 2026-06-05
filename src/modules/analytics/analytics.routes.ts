import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { tenantGuard } from "../../middlewares/tenant.guard.js";
import { getOverviewController } from "./analytics.controller.js";

const router = Router();

// Protected, tenant-scoped
router.use(requireAuth);
router.use(tenantGuard);

// GET /api/analytics/overview?from=2025-12-01&to=2025-12-05
router.get("/overview", getOverviewController);

export default router;
