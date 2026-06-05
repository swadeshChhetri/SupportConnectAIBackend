import { prisma } from "../../config/db.js";
/**
 * Create or resume a widget chat session.
 * Visitor = not authenticated user.
 */
export async function initWidgetSession(orgId, visitorId, visitorName = "Visitor") {
    return await prisma.$transaction(async (tx) => {
        const existing = await tx.chatSession.findFirst({
            where: {
                orgId,
                visitorId,
                status: "active",
            },
            orderBy: {
                updatedAt: "desc",
            },
        });
        if (existing)
            return existing;
        return await tx.chatSession.create({
            data: {
                orgId,
                visitorId,
                visitorName,
                createdById: null,
                title: `Chat with ${visitorName}`,
                status: "active",
            },
        });
    });
}
/**
 * Fetch chat history for widget UI
 */
export async function getWidgetMessages(sessionId) {
    return prisma.chatMessage.findMany({
        where: { sessionId },
        orderBy: { createdAt: "asc" },
    });
}
