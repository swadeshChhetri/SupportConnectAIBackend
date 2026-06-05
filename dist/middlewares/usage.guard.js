import { prisma } from "../config/db.js";
export const usageGuard = (type, increment = 1) => {
    return async (req, res, next) => {
        try {
            const orgId = req.orgId;
            if (!orgId) {
                return res.status(401).json({ success: false, message: "Unauthorized org" });
            }
            // 1️⃣ Load subscription + plan
            const subscription = await prisma.subscription.findUnique({
                where: { orgId },
                include: { plan: true },
            });
            if (!subscription) {
                return res.status(403).json({ success: false, message: "No subscription found" });
            }
            const plan = subscription.plan;
            // 2️⃣ Determine limit
            let limit;
            const LIMITS = {
                CHAT_MESSAGE: plan.maxMessages,
                AI_QUERY: plan.maxMessages,
                DOCUMENT_UPLOAD: plan.maxDocuments,
                VECTOR_UPSERT: plan.maxDocuments * 200, // could adjust later
                TICKET_CREATED: plan.maxTickets,
            };
            if (!(type in LIMITS)) {
                return res.status(500).json({
                    success: false,
                    message: `Unknown usage type: ${type}`,
                });
            }
            limit = LIMITS[type];
            // 3️⃣ Unlimited plan check (Enterprise)
            if (limit === 0) {
                return next();
            }
            // 4️⃣ Fetch current usage
            const usage = await prisma.usageLog.aggregate({
                where: { orgId, type },
                _sum: { count: true },
            });
            const current = usage._sum?.count ?? 0;
            // 5️⃣ Enforce limit
            if (current + increment > limit) {
                return res.status(429).json({
                    success: false,
                    message: `Usage limit reached for ${type}. Allowed: ${limit}`,
                });
            }
            return next();
        }
        catch (err) {
            console.error("UsageGuard Error:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to validate usage",
            });
        }
    };
};
