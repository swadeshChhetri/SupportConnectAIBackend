import { TicketStatus, TicketPriority } from "@prisma/client";
export function validateUpdateTicket(data) {
    const allowedStatus = Object.values(TicketStatus);
    const allowedPriority = Object.values(TicketPriority);
    if (data.status && !allowedStatus.includes(data.status)) {
        throw new Error("Invalid ticket status");
    }
    if (data.priority && !allowedPriority.includes(data.priority)) {
        throw new Error("Invalid ticket priority");
    }
    if (data.userId && typeof data.userId !== "string") {
        throw new Error("Invalid assignment userId");
    }
}
export const validateCreateTicket = (body) => {
    if (!body.subject || !body.description) {
        throw new Error("subject and description are required");
    }
};
