import { askAISuggestionService } from "../../api/aiServiceClient.js";
import { logUsage } from "../../utils/usage.js";
import { toTicketDetailDTO } from "./tickets.detail.dto.js";
import { toTicketListDTO } from "./tickets.dto.js";
import { ticketService } from "./tickets.service.js";
import { validateCreateTicket, validateUpdateTicket } from "./tickets.validation.js";
export const getTickets = async (req, res) => {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 20);
        const tickets = await ticketService.list(req.orgId, {
            page,
            limit,
        });
        res.json({
            success: true,
            meta: { page, limit },
            data: tickets.map(toTicketListDTO),
        });
    }
    catch {
        res.status(500).json({
            success: false,
            message: "Failed to fetch tickets",
        });
    }
};
export const getTicketById = async (req, res) => {
    try {
        console.log("Printing details to fetched the ticket by id", req.orgId, req.params);
        const ticket = await ticketService.getById(req.orgId, req.params.id);
        console.log("Printing details after successfully run the ticket service", ticket);
        if (!ticket) {
            return res
                .status(404)
                .json({ success: false, message: "Ticket not found" });
        }
        const dto = toTicketDetailDTO(ticket, req.user.userId);
        res.json({ success: true, data: dto });
    }
    catch (err) {
        res
            .status(500)
            .json({ success: false, message: "Failed to fetch ticket" });
    }
};
export const createTicket = async (req, res) => {
    try {
        validateCreateTicket(req.body);
        console.log("Printing Ticket details inside the controller", req.body);
        const ticket = await ticketService.create(req.orgId, req.user.userId, req.body);
        // ✅ TODO: log ticket creation
        await logUsage(req.orgId, "TICKET_CREATED", 1);
        res.json({ success: true, data: ticket });
    }
    catch (err) {
        res.status(400).json({
            success: false,
            message: err.message || "Failed to create ticket",
        });
    }
};
export const updateTicket = async (req, res) => {
    try {
        validateUpdateTicket(req.body);
        const updated = await ticketService.update(req.orgId, req.params.id, req.body);
        const dto = toTicketDetailDTO(updated, req.user.userId);
        res.json({
            success: true,
            data: dto,
        });
    }
    catch (err) {
        res.status(400).json({
            success: false,
            message: err.message || "Failed to update ticket",
        });
    }
};
export const suggestReplyController = async (req, res) => {
    try {
        const ticket = await ticketService.getById(req.orgId, req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }
        const suggestion = await askAISuggestionService(req.orgId, ticket.subject, ticket.description);
        res.json({
            success: true,
            data: {
                reply: suggestion.answer,
                sources: suggestion.sources ?? [],
                confidence: suggestion.confidence ?? 0,
            },
        });
    }
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message || "Failed to generate suggestion",
        });
    }
};
