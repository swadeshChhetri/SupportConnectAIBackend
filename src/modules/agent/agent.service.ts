// src/modules/agent/agent.service.ts
import { TicketStatus } from "@prisma/client";
import { prisma } from "../../config/db.js";

export async function getAgentTickets(params: {
  agentId: string;
  orgId: string;
  status?: string;
  cursor?: string;
  limit?: number;
}) {
  const {
    agentId,
    orgId,
    status,
    cursor,
    limit = 20,
  } = params;

  const tickets = await prisma.ticket.findMany({
    where: {
      orgId,
      userId: agentId,
      status: status ? (status as TicketStatus) : undefined,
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
