import { prisma } from "../../config/db.js";
export const getAllOrgsWithUsage = async () => {
    const orgs = await prisma.org.findMany({
        select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            createdAt: true,
        },
    });
    const usage = await prisma.usageLog.groupBy({
        by: ["orgId"],
        where: { type: "CHAT_MESSAGE" },
        _sum: { count: true },
    });
    const usageMap = new Map(usage.map((u) => [u.orgId, u._sum.count || 0]));
    return orgs.map((org) => ({
        ...org,
        messageCount: usageMap.get(org.id) || 0,
    }));
};
export const getOrgDetail = async (id) => {
    return prisma.org.findUnique({
        where: { id },
        include: {
            users: true,
            subscriptions: true,
        },
    });
};
export const updateOrgStatus = async (id, status) => {
    return prisma.org.update({
        where: { id },
        data: { status },
    });
};
