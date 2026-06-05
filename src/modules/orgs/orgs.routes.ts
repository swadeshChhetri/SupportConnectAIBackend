import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as controller from "./orgs.controller.js";


const router = Router();

// PLATFORM ADMIN ROUTES
router.get(
  "/orgs",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  controller.listPlatformOrgs
);

router.get(
  "/orgs/:id",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  controller.getPlatformOrgDetail
);

router.patch(
  "/orgs/:id/status",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  controller.updatePlatformOrgStatus
);

export default router;