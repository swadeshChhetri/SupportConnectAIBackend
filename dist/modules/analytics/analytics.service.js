import { prisma } from "../../config/db.js";
const buildCreatedAtFilter = (range) => {
    if (!range.from && !range.to)
        return undefined;
    const filter = {};
    if (range.from)
        filter.gte = range.from;
    if (range.to)
        filter.lte = range.to;
    return filter;
};
export const getAnalyticsOverview = async (orgId, range) => {
    const createdAtFilter = buildCreatedAtFilter(range);
    // Common where fragments
    const ticketWhere = { orgId };
    const sessionWhere = { orgId };
    const messageWhere = { session: { orgId } };
    const usageWhereBase = { orgId };
    if (createdAtFilter) {
        ticketWhere.createdAt = createdAtFilter;
        sessionWhere.createdAt = createdAtFilter;
        messageWhere.createdAt = createdAtFilter;
        usageWhereBase.createdAt = createdAtFilter;
    }
    // 1️⃣ Fetch subscription + plan (for limits)
    const subscription = await prisma.subscription.findUnique({
        where: { orgId },
        include: { plan: true },
    });
    if (!subscription || !subscription.plan) {
        throw new Error("No subscription/plan configured for this org");
    }
    const plan = subscription.plan;
    // 2️⃣ Run aggregations in parallel
    const [totalSessions, totalMessages, ticketsByStatus, usageByType, aiEscalationUsage,] = await Promise.all([
        prisma.chatSession.count({ where: sessionWhere }),
        prisma.chatMessage.count({ where: messageWhere }),
        prisma.ticket.groupBy({
            by: ["status"],
            where: ticketWhere,
            _count: { _all: true },
        }),
        prisma.usageLog.groupBy({
            by: ["type"],
            where: usageWhereBase,
            _sum: { count: true },
        }),
        prisma.usageLog.aggregate({
            where: {
                ...usageWhereBase,
                type: "TICKET_CREATED",
                meta: {
                    // meta.path requires Postgres JSONB support, which you have
                    path: ["source"],
                    equals: "AI_ESCALATION",
                },
            },
            _sum: { count: true },
        }),
    ]);
    // 3️⃣ Build usage map
    const usageMap = {};
    for (const row of usageByType) {
        usageMap[row.type] = row._sum.count ?? 0;
    }
    const messagesUsed = usageMap["CHAT_MESSAGE"] ?? 0;
    const aiQueriesUsed = usageMap["AI_QUERY"] ?? 0;
    const documentsUsed = usageMap["DOCUMENT_UPLOAD"] ?? 0;
    const ticketsUsed = usageMap["TICKET_CREATED"] ?? 0;
    const vectorUpserts = usageMap["VECTOR_UPSERT"] ?? 0;
    // 4️⃣ Tickets by status
    const statusStats = {};
    let totalTickets = 0;
    for (const row of ticketsByStatus) {
        statusStats[row.status] = row._count._all;
        totalTickets += row._count._all;
    }
    // 5️⃣ AI quality metrics (approx from usage + escalations)
    const lowConfidenceEscalations = aiEscalationUsage._sum.count ?? 0;
    const aiResponses = aiQueriesUsed; // every AI_QUERY is one answer
    const successRate = aiResponses === 0
        ? 1
        : (aiResponses - lowConfidenceEscalations) / aiResponses;
    const escalationRate = aiResponses === 0 ? 0 : lowConfidenceEscalations / aiResponses;
    // 6️⃣ Chat metrics
    const avgMessagesPerSession = totalSessions === 0 ? 0 : totalMessages / totalSessions;
    return {
        chat: {
            totalSessions,
            totalMessages,
            avgMessagesPerSession,
            aiEscalations: lowConfidenceEscalations,
        },
        tickets: {
            totalTickets,
            statusStats,
            aiEscalations: lowConfidenceEscalations,
        },
        usage: {
            messagesUsed,
            messagesLimit: plan.maxMessages,
            documentsUsed,
            documentsLimit: plan.maxDocuments,
            ticketsUsed,
            ticketsLimit: plan.maxTickets,
            vectorUpserts,
            vectorUpsertsLimit: plan.maxDocuments * 200, // convention
        },
        aiQuality: {
            responses: aiResponses,
            lowConfidence: lowConfidenceEscalations,
            successRate,
            escalationRate,
        },
    };
};
