import { prisma } from "../../config/db.js";
export const subscriptionService = {
    // List all available plans (for UI)
    async listPlans() {
        return prisma.subscriptionPlan.findMany({
            orderBy: { monthlyPrice: "asc" },
            select: {
                id: true,
                name: true,
                monthlyPrice: true,
                maxDocuments: true,
                maxMessages: true,
                maxTickets: true,
                maxAgents: true,
                maxStorageMB: true,
                createdAt: true,
            },
        });
    },
    // Get the current org's subscription + plan details
    async getCurrent(orgId) {
        return prisma.subscription.findUnique({
            where: { orgId },
            include: {
                plan: true,
            },
        });
    },
    // Upgrade (or downgrade) org to a different plan
    async upgrade(orgId, planId) {
        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
        });
        if (!plan) {
            const err = new Error("Subscription plan not found");
            err.status = 404;
            throw err;
        }
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
        // Upsert on orgId → if exists, update; else create
        const subscription = await prisma.subscription.upsert({
            where: { orgId },
            update: {
                planId: plan.id,
                startedAt: now,
                expiresAt,
            },
            create: {
                orgId,
                planId: plan.id,
                startedAt: now,
                expiresAt,
            },
            include: {
                plan: true,
            },
        });
        return subscription;
    },
};
