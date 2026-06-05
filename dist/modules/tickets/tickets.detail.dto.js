export function toTicketDetailDTO(ticket, currentUserId) {
    return {
        id: ticket.id,
        sessionId: ticket.session?.id,
        subject: ticket.subject,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        customer: ticket.session?.visitorName ?? "Unknown",
        assignedToMe: ticket.user?.id === currentUserId,
        messages: ticket.session?.messages?.map((m) => ({
            id: m.id,
            sender: m.senderType === "CUSTOMER"
                ? "user"
                : m.senderType === "AGENT"
                    ? "agent"
                    : m.senderType === "AI"
                        ? "ai"
                        : "user",
            message: m.text,
            createdAt: m.createdAt,
        })) ?? [],
    };
}
