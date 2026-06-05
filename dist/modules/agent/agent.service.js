import { prisma } from "../../config/db.js";
export async function getAgentTickets(params) {
    const { agentId, orgId, status, cursor, limit = 20, } = params;
    const tickets = await prisma.ticket.findMany({
        where: {
            orgId,
            userId: agentId,
            status: status ? status : undefined,
        },
        orderBy: [
            { priority: "desc" }, // URGENT first
            { createdAt: "asc" }, // older first
        ],
        take: limit + 1,
        ...(cursor && {
            skip: 1,
            cursor: { id: cursor },
        }),
        include: {
            session: {
                select: {
                    visitorName: true,
                },
            },
        },
    });
    const hasNextPage = tickets.length > limit;
    const items = hasNextPage ? tickets.slice(0, -1) : tickets;
    return {
        items,
        nextCursor: hasNextPage ? items[items.length - 1].id : null,
    };
}
