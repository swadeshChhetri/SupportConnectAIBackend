import { prisma } from "../config/db.js";
import { processIncomingMessage } from "../modules/chat/chat.service.js";
// Track online agents per org
const presence = new Map(); // orgId -> Set<userId>
// Add this helper function after the imports
function convertToFrontendMessage(dbMessage) {
    return {
        id: dbMessage.id,
        sessionId: dbMessage.sessionId,
        text: dbMessage.text,
        fileUrl: dbMessage.fileUrl,
        fileName: dbMessage.fileName,
        fileType: dbMessage.fileType,
        sender: dbMessage.senderType === "CUSTOMER" ? "user" :
            dbMessage.senderType === "AI" ? "ai" :
                dbMessage.senderType === "AGENT" ? "agent" : "ai",
        type: dbMessage.fileUrl ? "file" : "text", // or detect type from content if you have attachments
        createdAt: dbMessage.createdAt.toISOString(),
    };
}
export function setupSocket(io) {
    console.log("🔌 Socket.IO initialized");
    const widgetNs = io.of("/widget-chat");
    const adminNs = io.of("/admin-chat");
    /* --------------------------------------------------
       Helper: broadcast org presence
    -------------------------------------------------- */
    function broadcastPresence(orgId) {
        const set = presence.get(orgId) || new Set();
        adminNs.to(`org:${orgId}`).emit("presence:update", {
            orgId,
            onlineAgentIds: Array.from(set),
            count: set.size,
        });
    }
    /* ==================================================
       🟩 WIDGET CHAT (CUSTOMER)
    ================================================== */
    widgetNs.on("connection", async (socket) => {
        console.log("🧪 [WIDGET] namespace reached");
        const { sessionId, visitorId, widgetApiKey } = socket.handshake.auth;
        console.log("🧪 [WIDGET] handshake auth:", {
            sessionId,
            visitorId,
            widgetApiKey,
            socketId: socket.id,
        });
        if (!sessionId || !visitorId || !widgetApiKey) {
            console.error("❌ [WIDGET] missing auth params, disconnecting");
            return socket.disconnect();
        }
        // 🔐 Resolve orgId server-side
        const org = await prisma.org.findUnique({
            where: { widgetApiKey },
            select: { id: true },
        });
        if (!org) {
            console.error("❌ [WIDGET] invalid widgetApiKey, disconnecting");
            return socket.disconnect();
        }
        const orgId = org.id;
        socket.join(`session:${sessionId}`);
        console.log(`🟢 [WIDGET] connected → session=${sessionId}`);
        console.log("📊 [WIDGET] active widget sockets:", widgetNs.sockets.size);
        /* -------- History -------- */
        try {
            const history = await prisma.chatMessage.findMany({
                where: { sessionId },
                orderBy: { createdAt: "asc" },
                take: 60,
            });
            // ✅ Convert to frontend format
            const frontendHistory = history.map(convertToFrontendMessage);
            socket.emit("chat:history", frontendHistory);
            console.log("📜 [WIDGET] history sent", frontendHistory.length);
        }
        catch (err) {
            console.error("❌ [WIDGET] failed to load history", err);
        }
        /* -------- Typing -------- */
        socket.on("typing", () => {
            console.log("⌨️ [WIDGET] typing event");
            adminNs.to(`session:${sessionId}`).emit("typing", {
                sessionId,
                who: "user",
            });
        });
        const session = await prisma.chatSession.findUnique({
            where: { id: sessionId },
            select: { orgId: true },
        });
        if (!session || session.orgId !== orgId) {
            console.warn("Unauthorized session message attempt");
            return;
        }
        /* -------- Message -------- */
        socket.on("chat:send", async (payload) => {
            console.log("📩 [WIDGET] message received", payload);
            const { text, sessionId: payloadSessionId, tempId } = payload ?? {};
            if (payloadSessionId !== sessionId) {
                console.warn("⚠️ [WIDGET] session mismatch", {
                    payloadSessionId,
                    socketSessionId: sessionId,
                });
                return;
            }
            if (!text?.trim())
                return;
            try {
                const result = await processIncomingMessage({
                    sessionId,
                    text,
                    user: {
                        userId: visitorId,
                        orgId,
                        role: "CUSTOMER",
                        isPlatformAdmin: false,
                    },
                });
                const messages = result.messages || [];
                console.log(`📦 Processing ${messages.length} message(s):`, messages);
                if (messages.length === 0) {
                    console.warn("⚠️ No messages to send");
                    // Still send ACK to prevent frontend timeout
                    if (tempId) {
                        socket.emit("message:ack", { tempId, id: `no-msg-${Date.now()}` });
                    }
                    return;
                }
                for (const msg of messages) {
                    // ✅ Convert to frontend format
                    const frontendMsg = convertToFrontendMessage(msg);
                    console.log("📤 Broadcasting message:", frontendMsg);
                    widgetNs.to(`session:${sessionId}`).emit("chat:receive", frontendMsg);
                    adminNs.to(`session:${sessionId}`).emit("chat:receive", frontendMsg);
                    // ACK ONLY TO SENDER
                    if (tempId) {
                        socket.emit("message:ack", {
                            tempId,
                            id: frontendMsg.id, // Use frontend message ID
                        });
                        console.log("✅ [WIDGET] ACK sent", {
                            tempId,
                            messageId: frontendMsg.id,
                        });
                    }
                }
            }
            catch (err) {
                console.error("❌ [WIDGET] message processing error", err);
                // Send error ACK to prevent frontend timeout
                if (tempId) {
                    socket.emit("message:ack", {
                        tempId,
                        id: `error-${Date.now()}`,
                    });
                    console.log("⚠️ Sent error ACK due to processing failure");
                }
            }
        });
        socket.on("disconnect", (reason) => {
            console.log("🔴 [WIDGET] disconnected", {
                sessionId,
                socketId: socket.id,
                reason,
            });
        });
    });
    /* ==================================================
       🟦 ADMIN CHAT (AGENT)
    ================================================== */
    adminNs.on("connection", async (socket) => {
        console.log("🧪 [ADMIN] namespace reached");
        const { sessionId, orgId, userId } = socket.handshake.auth;
        // Track active session per socket
        let currentSessionId = sessionId || null;
        console.log("🧪 [ADMIN] handshake auth:", {
            sessionId,
            orgId,
            userId,
            socketId: socket.id,
        });
        if (!orgId || !userId) {
            console.error("❌ [ADMIN] missing auth params, disconnecting");
            return socket.disconnect();
        }
        socket.join(`org:${orgId}`);
        if (sessionId)
            socket.join(`session:${sessionId}`);
        console.log(`🟢 [ADMIN] connected → user=${userId} org=${orgId}`);
        /* -------- Presence -------- */
        if (!presence.has(orgId))
            presence.set(orgId, new Set());
        presence.get(orgId).add(userId);
        broadcastPresence(orgId);
        socket.on("join-session", async (newSessionId) => {
            if (!newSessionId)
                return;
            try {
                // 🔐 Validate session belongs to same org
                const session = await prisma.chatSession.findUnique({
                    where: { id: newSessionId },
                    select: { orgId: true },
                });
                if (!session || session.orgId !== orgId) {
                    console.warn("⚠️ [ADMIN] Unauthorized session join attempt", {
                        userId,
                        newSessionId,
                    });
                    return;
                }
                // Leave old session room
                if (currentSessionId) {
                    socket.leave(`session:${currentSessionId}`);
                    console.log(`🚪 [ADMIN] left session → ${currentSessionId}`);
                }
                // Join new session
                socket.join(`session:${newSessionId}`);
                currentSessionId = newSessionId;
                console.log(`🔁 [ADMIN] switched session → ${newSessionId}`);
            }
            catch (err) {
                console.error("❌ [ADMIN] join-session error", err);
            }
        });
        /* -------- History -------- */
        if (sessionId) {
            const history = await prisma.chatMessage.findMany({
                where: { sessionId },
                orderBy: { createdAt: "asc" },
                take: 60,
            });
            // ✅ Convert to frontend format
            const frontendHistory = history.map(convertToFrontendMessage);
            socket.emit("chat:history", frontendHistory);
            console.log("📜 [ADMIN] history sent", frontendHistory.length);
        }
        /* -------- Typing -------- */
        socket.on("typing", ({ sessionId }) => {
            console.log("⌨️ [ADMIN] typing", sessionId);
            widgetNs.to(`session:${sessionId}`).emit("typing", {
                sessionId,
                who: "agent",
                userId,
            });
        });
        /* -------- Message -------- */
        socket.on("chat:send", async ({ sessionId, text }) => {
            const session = await prisma.chatSession.findUnique({
                where: { id: sessionId },
                select: { status: true },
            });
            if (!session || session.status !== "active") {
                return;
            }
            console.log("📩 [ADMIN] message received", { sessionId, text });
            if (!sessionId || !text?.trim())
                return;
            const dbMsg = await prisma.chatMessage.create({
                data: {
                    sessionId,
                    senderType: "AGENT",
                    senderId: userId, // ← ADD THIS
                    text,
                },
            });
            await prisma.chatSession.update({
                where: { id: sessionId },
                data: {
                    createdById: userId,
                },
            });
            // ✅ Convert to frontend format
            const frontendMsg = convertToFrontendMessage(dbMsg);
            widgetNs.to(`session:${sessionId}`).emit("chat:receive", frontendMsg);
            adminNs.to(`session:${sessionId}`).emit("chat:receive", frontendMsg);
            adminNs.to(`org:${orgId}`).emit("session:read", { sessionId });
            console.log("✅ [ADMIN] message broadcasted", frontendMsg.id);
        });
        socket.on("disconnect", (reason) => {
            const set = presence.get(orgId);
            if (set) {
                set.delete(userId);
                broadcastPresence(orgId);
            }
            console.log("🔴 [ADMIN] disconnected", {
                userId,
                socketId: socket.id,
                reason,
            });
        });
    });
    return io;
}
