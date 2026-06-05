import { v4 as uuid } from "uuid";
import { initWidgetSession, getWidgetMessages, } from "./widget.service.js";
import { prisma } from "../../config/db.js";
import { uploadToS3 } from "../../integrations/s3/s3Client.js";
/**
 * STEP 1 — Initialize widget session
 */
export const createSession = async (req, res) => {
    try {
        const { visitorId } = req.body;
        const orgId = req.orgId;
        if (!orgId || !visitorId) {
            return res.status(400).json({
                success: false,
                message: "orgId and visitorId are required",
            });
        }
        const session = await initWidgetSession(orgId, visitorId);
        return res.json({ success: true, data: session });
    }
    catch (err) {
        console.error("createSession error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
export const uploadWidgetFile = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const orgId = req.orgId;
        const file = req.file;
        if (!file) {
            return res.status(400).json({ message: "File required" });
        }
        // Validate session belongs to org
        const session = await prisma.chatSession.findUnique({
            where: { id: sessionId },
            select: { orgId: true },
        });
        if (!session || session.orgId !== orgId) {
            return res.status(403).json({ message: "Invalid session" });
        }
        const ext = file.originalname.split(".").pop();
        const key = `chat-uploads/${orgId}/${uuid()}.${ext}`;
        const fileUrl = await uploadToS3(process.env.S3_BUCKET, key, file.buffer, file.mimetype);
        const message = await prisma.chatMessage.create({
            data: {
                sessionId,
                senderType: "CUSTOMER",
                senderId: null,
                text: null,
                fileUrl,
                fileName: file.originalname,
                fileType: file.mimetype,
            },
        });
        /* ---------------- SOCKET BROADCAST ---------------- */
        const io = req.app.get("io");
        const frontendMsg = {
            id: message.id,
            sessionId: message.sessionId,
            text: message.text,
            fileUrl: message.fileUrl,
            fileName: message.fileName,
            fileType: message.fileType,
            sender: "user",
            type: "file",
            createdAt: message.createdAt.toISOString(),
        };
        io.of("/widget-chat")
            .to(`session:${sessionId}`)
            .emit("chat:receive", frontendMsg);
        io.of("/admin-chat")
            .to(`session:${sessionId}`)
            .emit("chat:receive", frontendMsg);
        /* --------------------------------------------------- */
        return res.json({
            success: true,
            data: frontendMsg,
        });
    }
    catch (err) {
        console.error("uploadWidgetFile error:", err);
        return res.status(500).json({
            success: false,
            message: "Upload failed",
        });
    }
};
/**
 * STEP 2 — Fetch chat history (widget reconnect)
 */
export const getHistory = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const messages = await getWidgetMessages(sessionId);
        return res.json({ success: true, data: messages });
    }
    catch (err) {
        console.error("getHistory error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
/**
 * STEP 3 — Close widget session
 */
export const closeSession = async (req, res) => {
    try {
        const { sessionId } = req.body;
        await prisma.chatSession.update({
            where: { id: sessionId },
            data: { status: "closed" },
        });
        return res.json({ success: true });
    }
    catch (err) {
        console.error("closeSession error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
/**
 * STEP 4 — Get theme config
 */
export const getTheme = async (req, res) => {
    try {
        const orgId = req.orgId;
        if (!orgId) {
            return res.status(401).json({
                success: false,
                message: "Organization not found",
            });
        }
        // Default theme config (could fetch from Prisma in the future)
        return res.json({
            success: true,
            data: {
                primaryColor: "#0F172A",
                aiAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=ai",
                welcomeMessage: "Hi there! How can we help you today?",
                orgLogo: "https://api.dicebear.com/7.x/initials/svg?seed=CS",
            },
        });
    }
    catch (err) {
        console.error("getTheme error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
