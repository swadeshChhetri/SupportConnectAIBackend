import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";

import {
  getOrgAgentsController,
  inviteMemberController,
  updateMemberRoleController,
  deleteMemberController,
} from "./members.controller.js";

const router = Router();

// List members
router.get(
  "/",
  requireAuth,
  requireRole("OWNER", "ADMIN"),
  getOrgAgentsController
);

// Invite agent
router.post(
  "/invite",
  requireAuth,
  requireRole("OWNER", "ADMIN"),
  inviteMemberController
);

// Update role
router.patch(
  "/:id",
  requireAuth,
  requireRole("OWNER", "ADMIN"),
  updateMemberRoleController
);

// Delete member
router.delete(
  "/:id",
  requireAuth,
  requireRole("OWNER", "ADMIN"),
  deleteMemberController
);

export default router;
