import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { sendChatMessage, listSessions, getSessionDetails } from "./chat.controller.js";
import { tenantGuard } from './../../middlewares/tenant.guard.js';
import { usageGuard } from './../../middlewares/usage.guard.js';
import { subscriptionExpiryGuard } from "../../middlewares/subscriptionExpiry.guard.js";

const router = Router();

router.use(requireAuth);
router.use(tenantGuard);
router.use(subscriptionExpiryGuard); 

// router.post("/message", requireAuth, tenantGuard, usageGuard("CHAT_MESSAGE", 1), sendChatMessage); 
router.post("/message", requireAuth, tenantGuard, usageGuard("CHAT_MESSAGE", 1), sendChatMessage); 
router.get("/sessions", requireAuth, listSessions); 
router.get("/session/:sessionId", requireAuth, getSessionDetails);

export default router;
