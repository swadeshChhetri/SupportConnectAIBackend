export const toTicketListDTO = (ticket) => ({
    id: ticket.id,
    subject: ticket.subject,
    priority: ticket.priority,
    status: ticket.status,
    createdAt: ticket.createdAt,
    sla: {
        firstResponseDueAt: ticket.firstResponseDueAt,
        resolutionDueAt: ticket.resolutionDueAt,
        firstResponseBreached: ticket.firstResponseBreached,
        resolutionBreached: ticket.resolutionBreached,
    },
    session: {
        id: ticket.session?.id,
        visitorName: ticket.session?.visitorName,
    },
    assignedTo: ticket.user ? {
        id: ticket.user.id,
        name: ticket.user.name,
    } : null,
});
