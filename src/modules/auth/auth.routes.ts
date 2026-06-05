// src/modules/auth/auth.routes.ts
import { Router } from "express";
import { registerOrgOwner, login, me } from "./auth.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
// import { requireAuth } from "../../middlewares/auth.middleware.js";



const router = Router();

/**
 * POST /api/auth/registerOrgOwner
 * body: { name, email, password }
 */
router.post("/register", registerOrgOwner);

/**
 * POST /api/auth/login
 * body: { email, password }
 */
router.post("/login", login);

// protected
router.get(
  "/me",
  requireAuth,
  me
);

export default router;
