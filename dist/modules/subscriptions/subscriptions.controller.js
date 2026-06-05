import { subscriptionService } from "./subscriptions.service.js";
// GET /api/subscriptions/plans
export const getPlansController = async (req, res) => {
    try {
        const plans = await subscriptionService.listPlans();
        res.json({ success: true, data: plans });
    }
    catch (err) {
        console.error("getPlansController error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch subscription plans",
        });
    }
};
// GET /api/subscriptions/me
export const getMySubscriptionController = async (req, res) => {
    try {
        const orgId = req.orgId;
        if (!orgId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        const subscription = await subscriptionService.getCurrent(orgId);
        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: "No subscription found for this org",
            });
        }
        res.json({
            success: true,
            data: {
                id: subscription.id,
                orgId: subscription.orgId,
                startedAt: subscription.startedAt,
                expiresAt: subscription.expiresAt,
                plan: {
                    id: subscription.plan.id,
                    name: subscription.plan.name,
                    monthlyPrice: subscription.plan.monthlyPrice,
                    maxDocuments: subscription.plan.maxDocuments,
                    maxMessages: subscription.plan.maxMessages,
                    maxTickets: subscription.plan.maxTickets,
                    maxAgents: subscription.plan.maxAgents,
                    maxStorageMB: subscription.plan.maxStorageMB,
                },
            },
        });
    }
    catch (err) {
        console.error("getMySubscriptionController error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch subscription",
        });
    }
};
// POST /api/subscriptions/upgrade
export const upgradeSubscriptionController = async (req, res) => {
    try {
        const orgId = req.orgId;
        const { planId } = req.body;
        if (!orgId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        if (!planId) {
            return res.status(400).json({
                success: false,
                message: "planId is required",
            });
        }
        const subscription = await subscriptionService.upgrade(orgId, planId);
        res.json({
            success: true,
            data: {
                id: subscription.id,
                orgId: subscription.orgId,
                startedAt: subscription.startedAt,
                expiresAt: subscription.expiresAt,
                plan: {
                    id: subscription.plan.id,
                    name: subscription.plan.name,
                    monthlyPrice: subscription.plan.monthlyPrice,
                    maxDocuments: subscription.plan.maxDocuments,
                    maxMessages: subscription.plan.maxMessages,
                    maxTickets: subscription.plan.maxTickets,
                    maxAgents: subscription.plan.maxAgents,
                    maxStorageMB: subscription.plan.maxStorageMB,
                },
            },
        });
    }
    catch (err) {
        console.error("upgradeSubscriptionController error:", err);
        const status = err.status && Number.isInteger(err.status) ? err.status : 500;
        res.status(status).json({
            success: false,
            message: err.message || "Failed to upgrade subscription",
        });
    }
};
