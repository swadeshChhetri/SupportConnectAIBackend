// // src/modules/ticket/ticket.assignment.ts
// import { prisma } from "../../config/db.js";

// const ACTIVE_STATUSES = ["OPEN", "IN_PROGRESS"] as const;

// /**
//  * Assign ticket to least-loaded agent (load-based, fair)
//  */
// export async function assignTicketToAgent(
//   ticketId: string,
//   orgId: string
// ) {
//   return prisma.$transaction(async (tx) => {
//     // 1️⃣ Fetch eligible agents
//     const agents = await tx.user.findMany({
//       where: {
//         orgId,
//         role: "AGENT",
//         status: "ACTIVE",
//       },
//       select: {
//         id: true,
//         lastAssignedAt: true,
//       },
//     });

//     if (agents.length === 0) {
//       return null;
//     }

//     // 2️⃣ Aggregate active ticket counts (ONE QUERY)
//     const loads = await tx.ticket.groupBy({
//       by: ["userId"],
//       where: {
//         orgId,
//         status: { in: ACTIVE_STATUSES as any },
//         userId: { in: agents.map(a => a.id) },
//       },
//       _count: { _all: true },
//     });

//     const loadMap = new Map<string, number>();
//     loads.forEach(l => {
//       loadMap.set(l.userId!, l._count._all);
//     });

//     // 3️⃣ Pick least-loaded agent (with tie-breaker)
//     const selectedAgent = agents
//       .map(agent => ({
//         ...agent,
//         load: loadMap.get(agent.id) ?? 0,
//       }))
//       .sort((a, b) => {
//         if (a.load !== b.load) return a.load - b.load;

//         const aTime = a.lastAssignedAt?.getTime() ?? 0;
//         const bTime = b.lastAssignedAt?.getTime() ?? 0;

//         return aTime - bTime;
//       })[0];

//     // 4️⃣ Assign ticket
//     await tx.ticket.update({
//       where: { id: ticketId },
//       data: {
//         userId: selectedAgent.id,
//         status: "IN_PROGRESS",
//       },
//     });

//     // 5️⃣ Update assignment timestamp
//     await tx.user.update({
//       where: { id: selectedAgent.id },
//       data: {
//         lastAssignedAt: new Date(),
//       },
//     });

//     return selectedAgent.id;
//   });
// }


// src/modules/ticket/ticket.assignment.ts
import { Prisma } from "@prisma/client";

const ACTIVE_STATUSES = ["OPEN", "IN_PROGRESS"] as const;

export async function assignTicketToAgent(
  tx: Prisma.TransactionClient,
  ticketId: string,
  orgId: string
) {
  console.log("🟢 [ASSIGN_START]", {
    ticketId,
    orgId,
    at: new Date().toISOString(),
  });

  try {

    // 1️⃣ Fetch eligible agents
    const agents = await tx.user.findMany({
      where: {
        orgId,
        role: "AGENT",
        status: "ACTIVE",
      },
      select: {
        id: true,
        lastAssignedAt: true,
      },
    });

    console.log("🔍 [AGENTS_FOUND]", {
      count: agents.length,
      agentIds: agents.map(a => a.id),
    });

    if (agents.length === 0) {
      console.warn("⚠️ [NO_ELIGIBLE_AGENTS]");
      return null;
    }

    // 2️⃣ Aggregate active ticket counts
    const loads = await tx.ticket.groupBy({
      by: ["userId"],
      where: {
        orgId,
        status: { in: ACTIVE_STATUSES as any },
        userId: { in: agents.map(a => a.id) },
      },
      _count: { _all: true },
    });

    console.log("📊 [LOADS_RAW]", loads);

    const loadMap = new Map<string, number>();
    loads.forEach(l => {
      loadMap.set(l.userId!, l._count._all);
    });

    console.log("📊 [LOAD_MAP]", Object.fromEntries(loadMap));

    // 3️⃣ Pick least-loaded agent
    const selectedAgent = agents
      .map(agent => ({
        ...agent,
        load: loadMap.get(agent.id) ?? 0,
      }))
      .sort((a, b) => {
        if (a.load !== b.load) return a.load - b.load;

        const aTime = a.lastAssignedAt?.getTime() ?? 0;
        const bTime = b.lastAssignedAt?.getTime() ?? 0;

        return aTime - bTime;
      })[0];

    console.log("🎯 [SELECTED_AGENT]", selectedAgent);

    if (!selectedAgent) {
      console.error("❌ [NO_AGENT_SELECTED]");
      return null;
    }

    // 4️⃣ Assign ticket
    const updatedTicket = await tx.ticket.update({
      where: { id: ticketId },
      data: {
        userId: selectedAgent.id,
        status: "IN_PROGRESS",
      },
    });

    console.log("✅ [TICKET_UPDATED]", {
      ticketId: updatedTicket.id,
      assignedUserId: updatedTicket.userId,
      status: updatedTicket.status,
    });

    // 5️⃣ Update assignment timestamp
    const updatedUser = await tx.user.update({
      where: { id: selectedAgent.id },
      data: {
        lastAssignedAt: new Date(),
      },
    });

    console.log("⏱ [USER_TIMESTAMP_UPDATED]", {
      userId: updatedUser.id,
      lastAssignedAt: updatedUser.lastAssignedAt,
    });

    return selectedAgent.id;

  } catch (error) {
    console.error("🔥 [ASSIGN_FAILED]", {
      ticketId,
      orgId,
      error,
    });
    throw error; // important — don’t swallow errors
  }
}
