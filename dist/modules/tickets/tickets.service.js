import { prisma } from "../../config/db.js";
import { TicketDomainService } from "./ticket.domain.service.js";
export const ticketService = {
    list: async (orgId, opts) => {
        console.log("Printing org Id inside the service", orgId);
        const skip = (opts.page - 1) * opts.limit;
        return prisma.ticket.findMany({
            where: { orgId },
            orderBy: { createdAt: "desc" },
            include: {
                session: {
                    select: {
                        id: true,
                        visitorName: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });
    },
    getById: async (orgId, ticketId) => {
        console.log("=== getById CALLED ===");
        console.log("Incoming orgId:", orgId);
        console.log("Incoming ticketId:", ticketId);
        try {
            const ticket = await prisma.ticket.findFirst({
                where: {
                    id: ticketId,
                    orgId,
                },
                include: {
                    session: {
                        select: {
                            id: true,
                            visitorName: true,
                            messages: {
                                orderBy: { createdAt: "asc" },
                                select: {
                                    id: true,
                                    senderType: true,
                                    senderId: true,
                                    text: true,
                                    createdAt: true,
                                },
                            },
                        },
                    },
                    user: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });
            console.log("DB RESULT:", ticket);
            return ticket;
        }
        catch (err) {
            console.error("PRISMA ERROR in getById:", err);
            throw err; // Let controller handle response
        }
    },
    create: async (orgId, userId, data) => {
        console.log("Printing OrgID inside the ticketService", orgId);
        const ticket = await prisma.ticket.create({
            data: {
                orgId,
                userId,
                sessionId: data.sessionId,
                serviceType: data.serviceType,
                subject: data.subject,
                description: data.description,
                answers: data.answers ?? {},
                priority: data.priority ?? "MEDIUM",
                slaPriority: data.priority ?? "MEDIUM",
                slaFirstResponseMins: 60,
                slaResolutionMins: 1440,
                firstResponseDueAt: new Date(Date.now() + 60 * 60000),
                resolutionDueAt: new Date(Date.now() + 1440 * 60000),
            },
        });
        // 8eb60f96-a68f-473b-bdc3-6563fe328241
        console.log("Printing Ticket after successfully created", ticket);
        await TicketDomainService.onTicketCreated(ticket.id);
        return ticket;
    },
    update: async (orgId, ticketId, data) => {
        const ticket = await prisma.ticket.findFirst({
            where: { id: ticketId, orgId },
        });
        if (!ticket) {
            throw new Error("Ticket not found");
        }
        // 1️⃣ Handle status change through domain
        if (data.status && data.status !== ticket.status) {
            await TicketDomainService.onStatusChanged(ticketId, data.status);
        }
        // 2️⃣ Handle assignment change
        if (data.userId && data.userId !== ticket.userId) {
            await prisma.user.update({
                where: { id: data.userId },
                data: { lastAssignedAt: new Date() },
            });
        }
        // 3️⃣ Build safe update object dynamically
        const updateData = {};
        if (data.priority) {
            updateData.priority = data.priority;
        }
        if (data.userId) {
            updateData.userId = data.userId;
        }
        // Only run update if needed
        let updatedTicket = ticket;
        if (Object.keys(updateData).length > 0) {
            updatedTicket = await prisma.ticket.update({
                where: { id: ticketId },
                data: updateData,
                include: {
                    session: {
                        select: {
                            id: true,
                            visitorName: true,
                        },
                    },
                    user: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });
        }
        else {
            updatedTicket = await prisma.ticket.findUnique({
                where: { id: ticketId },
                include: {
                    session: {
                        select: {
                            id: true,
                            visitorName: true,
                        },
                    },
                    user: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });
        }
        return updatedTicket;
    },
};
