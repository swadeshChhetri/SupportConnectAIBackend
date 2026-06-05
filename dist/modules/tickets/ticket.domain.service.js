import { prisma } from "../../config/db.js";
/* ─────────────────────────────────────────────
   SLA CONFIG (hardcoded for now – interview OK)
───────────────────────────────────────────── */
const SLA_CONFIG = {
    LOW: { firstResponseMins: 240, resolutionMins: 4320 },
    MEDIUM: { firstResponseMins: 120, resolutionMins: 2880 },
    HIGH: { firstResponseMins: 60, resolutionMins: 1440 },
    URGENT: { firstResponseMins: 15, resolutionMins: 720 },
};
function minutesBetween(a, b) {
    return Math.floor((a.getTime() - b.getTime()) / 60000);
}
export const TicketDomainService = {
    /* ─────────────────────────────────────────────
       1️⃣ Ticket creation hook
    ───────────────────────────────────────────── */
    async onTicketCreated(ticketId) {
        const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
        if (!ticket)
            return;
        const sla = SLA_CONFIG[ticket.priority];
        const openedAt = ticket.createdAt;
        await prisma.ticket.update({
            where: { id: ticketId },
            data: {
                slaPriority: ticket.priority,
                slaFirstResponseMins: sla.firstResponseMins,
                slaResolutionMins: sla.resolutionMins,
                firstResponseDueAt: new Date(openedAt.getTime() + sla.firstResponseMins * 60000),
                resolutionDueAt: new Date(openedAt.getTime() + sla.resolutionMins * 60000),
                lastSlaClockStartedAt: openedAt,
            },
        });
    },
    /* ─────────────────────────────────────────────
       2️⃣ Agent message hook (CORE)
    ───────────────────────────────────────────── */
    async onAgentMessageSent(ticketId, messageAt) {
        const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
        if (!ticket || ticket.status === "CLOSED")
            return;
        const updates = {};
        /* First response SLA */
        if (!ticket.firstAgentResponseAt) {
            updates.firstAgentResponseAt = messageAt;
            if (messageAt > ticket.firstResponseDueAt) {
                updates.firstResponseBreached = true;
            }
            if (ticket.status === "OPEN") {
                updates.status = "IN_PROGRESS";
            }
        }
        /* Pause resolution SLA */
        if (ticket.lastSlaClockStartedAt) {
            updates.resolutionTimeConsumedMins =
                ticket.resolutionTimeConsumedMins +
                    minutesBetween(messageAt, ticket.lastSlaClockStartedAt);
            updates.lastSlaClockStartedAt = null;
        }
        if ((updates.resolutionTimeConsumedMins ??
            ticket.resolutionTimeConsumedMins) > ticket.slaResolutionMins) {
            updates.resolutionBreached = true;
        }
        await prisma.ticket.update({
            where: { id: ticketId },
            data: updates,
        });
    },
    /* ─────────────────────────────────────────────
       3️⃣ Customer message hook
    ───────────────────────────────────────────── */
    async onCustomerMessageSent(ticketId, messageAt) {
        const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
        if (!ticket ||
            ticket.status === "RESOLVED" ||
            ticket.status === "CLOSED")
            return;
        if (!ticket.lastSlaClockStartedAt) {
            await prisma.ticket.update({
                where: { id: ticketId },
                data: { lastSlaClockStartedAt: messageAt },
            });
        }
    },
    /* ─────────────────────────────────────────────
       4️⃣ Status change hook
    ───────────────────────────────────────────── */
    // async onStatusChanged(
    //   ticketId: string,
    //   newStatus: TicketStatus,
    //   changedAt = new Date()
    // ) {
    //   const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    //   if (!ticket || ticket.status === "CLOSED") return;
    //   const updates: any = { status: newStatus };
    //   /* Pause SLA when resolving or closing */
    //   if (
    //     (newStatus === "RESOLVED" || newStatus === "CLOSED") &&
    //     ticket.lastSlaClockStartedAt
    //   ) {
    //     updates.resolutionTimeConsumedMins =
    //       ticket.resolutionTimeConsumedMins +
    //       minutesBetween(changedAt, ticket.lastSlaClockStartedAt);
    //     updates.lastSlaClockStartedAt = null;
    //   }
    //   if (newStatus === "RESOLVED") {
    //     updates.resolvedAt = changedAt;
    //   }
    //   if (newStatus === "OPEN" && ticket.resolvedAt) {
    //     updates.resolvedAt = null;
    //     updates.lastSlaClockStartedAt = changedAt;
    //   }
    //   if (newStatus === "CLOSED") {
    //     updates.closedAt = changedAt;
    //   }
    //   if (
    //     (updates.resolutionTimeConsumedMins ??
    //       ticket.resolutionTimeConsumedMins) > ticket.slaResolutionMins
    //   ) {
    //     updates.resolutionBreached = true;
    //   }
    //   await prisma.ticket.update({
    //     where: { id: ticketId },
    //     data: updates,
    //   });
    // },
    async onStatusChanged(ticketId, newStatus, changedAt = new Date()) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
        });
        if (!ticket)
            return;
        // 🚫 Prevent changes after CLOSED
        if (ticket.status === "CLOSED")
            return;
        const updates = { status: newStatus };
        /* Pause SLA when resolving or closing */
        if ((newStatus === "RESOLVED" || newStatus === "CLOSED") &&
            ticket.lastSlaClockStartedAt) {
            updates.resolutionTimeConsumedMins =
                ticket.resolutionTimeConsumedMins +
                    minutesBetween(changedAt, ticket.lastSlaClockStartedAt);
            updates.lastSlaClockStartedAt = null;
        }
        if (newStatus === "RESOLVED") {
            updates.resolvedAt = changedAt;
        }
        if (newStatus === "OPEN" && ticket.resolvedAt) {
            updates.resolvedAt = null;
            updates.lastSlaClockStartedAt = changedAt;
        }
        if (newStatus === "CLOSED") {
            updates.closedAt = changedAt;
            // 🔒 IMPORTANT: lock chat session
            await prisma.chatSession.update({
                where: { id: ticket.sessionId },
                data: { status: "closed" },
            });
        }
        if ((updates.resolutionTimeConsumedMins ??
            ticket.resolutionTimeConsumedMins) > ticket.slaResolutionMins) {
            updates.resolutionBreached = true;
        }
        await prisma.ticket.update({
            where: { id: ticketId },
            data: updates,
        });
    }
};
