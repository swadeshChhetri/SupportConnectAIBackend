import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { tenantGuard } from "../../middlewares/tenant.guard.js";
import {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  suggestReplyController,
} from "./tickets.controller.js";
import { usageGuard } from "../../middlewares/usage.guard.js";
import { subscriptionExpiryGuard } from "../../middlewares/subscriptionExpiry.guard.js";



const router = Router();

// Multi-tenant protection
router.use(requireAuth);
router.use(tenantGuard);
router.use(subscriptionExpiryGuard);

router.get("/", requireRole("OWNER", "ADMIN", "AGENT"), getTickets);
router.get("/:id", requireRole("OWNER", "ADMIN", "AGENT"), getTicketById);
router.patch("/:id", requireRole("OWNER", "ADMIN", "AGENT"), updateTicket);
router.post("/:id/suggest-reply", suggestReplyController);

// Routes
router.post("/", usageGuard("TICKET_CREATED", 1), createTicket);


export default router;

