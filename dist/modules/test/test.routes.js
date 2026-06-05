import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { tenantGuard } from "../../middlewares/tenant.guard.js";
const router = Router();
router.get("/protected", requireAuth, tenantGuard, (req, res) => {
    return res.json({
        success: true,
        userId: req.user?.userId,
        orgId: req.orgId,
    });
});
export default router;
