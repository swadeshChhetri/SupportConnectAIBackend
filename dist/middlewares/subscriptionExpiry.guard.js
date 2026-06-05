import { prisma } from "../config/db.js";
export const subscriptionExpiryGuard = async (req, res, next) => {
    try {
        const orgId = req.orgId;
        if (!orgId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized org",
            });
        }
        const subscription = await prisma.subscription.findUnique({
            where: { orgId },
            include: { plan: true },
        });
        if (!subscription) {
            return res.status(403).json({
                success: false,
                message: "No subscription found for this organization.",
            });
        }
        // Optional: FREE plan never expires
        const isFreePlan = subscription.plan.name.toLowerCase() === "free";
        if (!isFreePlan) {
            const now = new Date();
            if (subscription.expiresAt < now) {
                return res.status(402).json({
                    success: false,
                    message: "Your subscription has expired. Please renew to continue using the service.",
                });
            }
        }
        return next();
    }
    catch (err) {
        console.error("subscriptionExpiryGuard error:", err);
        return res.status(500).json({
            success: false,
            message: "Subscription validation failed",
        });
    }
};
