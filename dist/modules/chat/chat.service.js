// src/modules/chat/chat.service.ts
import { prisma } from "../../config/db.js";
import { askAIService } from "../../api/aiServiceClient.js";
import { classifyIntent } from "../support/intent.classifier.js";
import { SUPPORT_QUESTIONS } from "../support/support.questions.js";
import { assignTicketToAgent } from "../tickets/ticket.assignment.js";
import { TicketDomainService } from "../tickets/ticket.domain.service.js";
import { ChatIntent, AIExecutionMode, } from "./chat.types.js";
import { UsageDomainService } from "../usage/usage.domain.service.js";
/* ───────────────── HELPERS ───────────────── */
function mapIntent(raw) {
    if (raw === "greeting")
        return ChatIntent.SMALL_TALK;
    if (raw === "ask_capabilities")
        return ChatIntent.SERVICE_OVERVIEW;
    if (raw === "human_request")
        return ChatIntent.HUMAN_REQUEST;
    if (raw.startsWith("support_"))
        return ChatIntent.SUPPORT_REQUEST;
    return ChatIntent.KNOWLEDGE_QUERY;
}
async function storeMessage(params) {
    const client = params.tx ?? prisma;
    const msg = await client.chatMessage.create({
        data: {
            sessionId: params.sessionId,
            senderType: params.senderType,
            senderId: params.senderId ?? null,
            text: params.text,
        },
    });
    await client.chatSession.update({
        where: { id: params.sessionId },
        data: { updatedAt: new Date() },
    });
    return msg;
}
/* ───────────────── MAIN ───────────────── */
export async function processIncomingMessage(params) {
    const { sessionId, text, user } = params;
    if (!user.orgId) {
        throw new Error("Platform admin cannot access chat domain");
    }
    const session = await prisma.chatSession.findFirst({
        where: { id: sessionId, orgId: user.orgId, status: "active" },
    });
    if (!session)
        throw new Error("Invalid session");
    /* 🔹 STATE GUARD */
    if (session.state === "IN_SERVICE" &&
        (session.currentService === null || session.answers === null)) {
        throw new Error("Corrupted chat session state");
    }
    const senderType = user.role === "AGENT" ? "AGENT" : "CUSTOMER";
    const senderId = senderType === "AGENT" ? user.userId : session.visitorId ?? null;
    const messages = [];
    /* 🔹 STORE USER MESSAGE + USAGE */
    const userMsg = await prisma.$transaction(async (tx) => {
        const msg = await storeMessage({
            tx,
            sessionId,
            senderType,
            senderId,
            text,
        });
        await UsageDomainService.record({
            tx,
            orgId: user.orgId,
            type: "CHAT_MESSAGE",
        });
        return msg;
    });
    messages.push(userMsg);
    const existingTicket = await prisma.ticket.findFirst({
        where: { sessionId },
        select: { id: true },
    });
    if (existingTicket || senderType !== "CUSTOMER") {
        return { messages };
    }
    /* ───────── QUESTIONNAIRE MODE ───────── */
    if (session.state === "IN_SERVICE") {
        const service = session.currentService;
        const answers = session.answers ?? {};
        if (!answers.issue) {
            const issue = text
                .toLowerCase()
                .replace(/[^a-z\s]/g, "")
                .replace(/\s+/g, "_");
            await prisma.chatSession.update({
                where: { id: sessionId },
                data: { answers: { ...answers, issue }, questionIndex: 0 },
            });
            const questions = SUPPORT_QUESTIONS[service]?.[issue] ??
                SUPPORT_QUESTIONS[service]?.general;
            if (!questions)
                throw new Error("Invalid service/issue combination");
            messages.push(await storeMessage({
                sessionId,
                senderType: "AI",
                text: questions[0],
            }));
            return { messages };
        }
        const issue = answers.issue;
        const questions = SUPPORT_QUESTIONS[service]?.[issue] ??
            SUPPORT_QUESTIONS[service]?.general;
        const index = session.questionIndex ?? 0;
        const updatedAnswers = { ...answers, [`q${index}`]: text };
        const nextQuestion = questions[index + 1];
        if (nextQuestion) {
            await prisma.chatSession.update({
                where: { id: sessionId },
                data: { answers: updatedAnswers, questionIndex: index + 1 },
            });
            messages.push(await storeMessage({
                sessionId,
                senderType: "AI",
                text: nextQuestion,
            }));
            return { messages };
        }
        /* 🔹 CREATE TICKET */
        await prisma.$transaction(async (tx) => {
            const ticket = await tx.ticket.create({
                data: {
                    orgId: session.orgId,
                    sessionId,
                    userId: session.createdById,
                    serviceType: service.toUpperCase(),
                    subject: `${service.toUpperCase()} Support Request`,
                    description: Object.values(updatedAnswers).join("\n"),
                    answers: updatedAnswers,
                    priority: "MEDIUM",
                    status: "OPEN",
                    slaPriority: "MEDIUM",
                    slaFirstResponseMins: 60,
                    slaResolutionMins: 1440,
                    firstResponseDueAt: new Date(Date.now() + 60 * 60000),
                    resolutionDueAt: new Date(Date.now() + 1440 * 60000),
                },
            });
            await UsageDomainService.record({
                tx,
                orgId: session.orgId,
                type: "TICKET_CREATED",
            });
            await TicketDomainService.onTicketCreated(ticket.id);
            await assignTicketToAgent(tx, ticket.id, session.orgId);
            await tx.chatSession.update({
                where: { id: sessionId },
                data: {
                    state: "IDLE",
                    currentService: null,
                    questionIndex: null,
                    answers: {},
                },
            });
        });
        messages.push(await storeMessage({
            sessionId,
            senderType: "AI",
            text: "🎫 Your support ticket has been created. Our support team will contact you shortly.",
        }));
        return { messages };
    }
    /* ───────── FREE CHAT MODE ───────── */
    const rawIntent = classifyIntent(text);
    const intent = mapIntent(rawIntent);
    /* SMALL TALK */
    if (intent === ChatIntent.SMALL_TALK) {
        messages.push(await storeMessage({
            sessionId,
            senderType: "AI",
            text: "Hello 👋 How can I help you today?",
        }));
        return { messages };
    }
    /* SERVICE OVERVIEW */
    if (intent === ChatIntent.SERVICE_OVERVIEW) {
        messages.push(await storeMessage({
            sessionId,
            senderType: "AI",
            text: "What problem are you facing?\n• Login issue\n• Billing\n• Technical issue",
        }));
        return { messages };
    }
    /* SUPPORT REQUEST */
    if (intent === ChatIntent.SUPPORT_REQUEST) {
        const service = rawIntent.replace("support_", "");
        await prisma.chatSession.update({
            where: { id: sessionId },
            data: {
                state: "IN_SERVICE",
                currentService: service,
                questionIndex: null,
                answers: { service },
            },
        });
        messages.push(await storeMessage({
            sessionId,
            senderType: "AI",
            text: getSubServicePrompt(service),
        }));
        return { messages };
    }
    /* HUMAN REQUEST */
    if (intent === ChatIntent.HUMAN_REQUEST) {
        messages.push(await storeMessage({
            sessionId,
            senderType: "AI",
            text: "I’m connecting you with a support agent now.",
        }));
        await createTicketForHumanRequest({
            sessionId,
            orgId: session.orgId,
            userId: session.createdById,
            initialMessage: text,
        });
        await prisma.chatSession.update({
            where: { id: sessionId },
            data: { state: "AGENT_HANDOVER" },
        });
        return { messages };
    }
    /* AI KNOWLEDGE (RAG) */
    try {
        const historyRaw = await prisma.chatMessage.findMany({
            where: { sessionId },
            orderBy: { createdAt: "asc" },
            take: 10,
        });
        const history = historyRaw
            .filter((m) => m.text !== null)
            .map((m) => ({
            sender: m.senderType === "AI" ? "assistant" : "user",
            text: m.text,
        }));
        const aiRes = await askAIService({
            orgId: user.orgId,
            query: text,
            history,
            mode: AIExecutionMode.RAG,
        });
        if (aiRes.answer && aiRes.confidence >= 0.7) {
            messages.push(await storeMessage({
                sessionId,
                senderType: "AI",
                text: aiRes.answer,
            }));
            return { messages };
        }
    }
    catch { }
    /* 🔹 FALLBACK */
    messages.push(await storeMessage({
        sessionId,
        senderType: "AI",
        text: "I may need a bit more detail to help you. Could you explain your issue?",
    }));
    return { messages };
}
/* ───────────────── HELPERS ───────────────── */
function getSubServicePrompt(service) {
    if (service === "account") {
        return `What’s happening? • Can't log in • Forgot password • Account locked`;
    }
    if (service === "billing") {
        return `What billing issue are you facing? • Payment failed • Charged twice • Invoice missing`;
    }
    return "Please briefly describe the issue.";
}
async function createTicketForHumanRequest({ sessionId, orgId, userId, initialMessage, }) {
    return prisma.$transaction(async (tx) => {
        const ticket = await tx.ticket.create({
            data: {
                orgId,
                sessionId,
                userId: userId ?? undefined,
                serviceType: "GENERAL",
                subject: "Agent Handover Request",
                description: initialMessage,
                answers: { initialMessage },
                priority: "HIGH",
                status: "OPEN",
                slaPriority: "HIGH",
                slaFirstResponseMins: 60,
                slaResolutionMins: 1440,
                firstResponseDueAt: new Date(Date.now() + 60 * 60000),
                resolutionDueAt: new Date(Date.now() + 1440 * 60000),
            },
        });
        await UsageDomainService.record({
            tx,
            orgId,
            type: "TICKET_CREATED",
        });
        await TicketDomainService.onTicketCreated(ticket.id);
        await assignTicketToAgent(tx, ticket.id, orgId);
        return ticket;
    });
}
/* ─────────────────────────────────────────────
   READ HELPERS (USED BY CONTROLLER)
───────────────────────────────────────────── */
export async function getUserChatSessions(user) {
    if (!user.orgId) {
        throw new Error("Platform admin cannot access tenant sessions");
    }
    return prisma.chatSession.findMany({
        where: { orgId: user.orgId },
        orderBy: { updatedAt: "desc" },
        include: {
            _count: { select: { messages: true } },
        },
    });
}
export async function getSingleSession(sessionId, user) {
    if (!user.orgId) {
        throw new Error("Platform admin cannot access tenant sessions");
    }
    return prisma.chatSession.findFirst({
        where: {
            id: sessionId,
            orgId: user.orgId,
        },
    });
}
export async function getPaginatedMessages(sessionId, cursor) {
    const PAGE_SIZE = 30;
    const msgs = await prisma.chatMessage.findMany({
        where: { sessionId },
        orderBy: { createdAt: "desc" },
        take: PAGE_SIZE,
        ...(cursor && {
            skip: 1,
            cursor: { id: cursor },
        }),
    });
    return {
        messages: msgs.reverse(),
        nextCursor: msgs.length === PAGE_SIZE ? msgs[msgs.length - 1].id : null,
    };
}
