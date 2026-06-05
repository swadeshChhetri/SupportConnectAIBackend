import { Router } from "express";
import { listAgentTickets } from "./agent.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/auth.middleware.js";

const router = Router();


router.get(
  "/tickets",
  requireAuth,
  requireRole("AGENT"),
  listAgentTickets
);

export default router;
