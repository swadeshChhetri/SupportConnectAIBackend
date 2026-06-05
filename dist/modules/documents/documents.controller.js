import { prisma } from "../../config/db.js";
import { uploadToS3 } from "../../integrations/s3/s3Client.js";
import { triggerDocumentIngestion } from "../../integrations/ai-service/ingest.service.js";
import { v4 as uuid } from "uuid";
import { logUsage } from "../../utils/usage.js";
export const uploadDocument = async (req, res) => {
    try {
        const file = req.file;
        const user = req.user;
        if (!file) {
            return res.status(400).json({ success: false, message: "File is required" });
        }
        if (!user?.orgId) {
            return res.status(400).json({ success: false, message: "User orgId is required" });
        }
        // 1️⃣ Log usage BEFORE expensive operations
        await logUsage(user.orgId, "DOCUMENT_UPLOAD", 1, {
            filename: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
        });
        const ext = file.originalname.split(".").pop();
        const key = `documents/${user.orgId}/${uuid()}.${ext}`;
        // 2️⃣ Upload to S3
        const fileUrl = await uploadToS3(process.env.S3_BUCKET, key, file.buffer, file.mimetype);
        // 3️⃣ Save in DB
        const doc = await prisma.document.create({
            data: {
                orgId: user.orgId,
                userId: user.userId,
                title: req.body.title || file.originalname,
                fileKey: key,
                fileSize: file.size,
                fileType: file.mimetype,
                status: "processing",
                ingestionStep: "QUEUED",
            },
        });
        // 4️⃣ Log usage for AI ingestion trigger
        await logUsage(user.orgId, "AI_QUERY", 1, {
            type: "document_ingestion",
            documentId: doc.id,
        });
        // 5️⃣ Trigger FastAPI ingestion
        const aiRes = await triggerDocumentIngestion({
            documentId: doc.id,
            orgId: user.orgId,
            fileKey: key,
            url: fileUrl,
        });
        if (aiRes.status === "failed_to_start") {
            await prisma.document.update({
                where: { id: doc.id },
                data: {
                    status: "failed",
                    ingestionStep: "failed",
                    errorMessage: "AI trigger failed"
                }
            });
        }
        return res.json({
            success: true,
            message: "Document uploaded. Ingestion started.",
            data: {
                documentId: doc.id,
                fileUrl,
                status: "uploaded_and_processing",
            },
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Document upload failed" });
    }
};
export const getDocuments = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        if (!orgId) {
            return res.status(400).json({ success: false, message: "OrgId is required" });
        }
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 50;
        const [items, total] = await Promise.all([
            prisma.document.findMany({
                where: { orgId },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.document.count({ where: { orgId } }),
        ]);
        return res.json({
            success: true,
            data: {
                items,
                total,
                page,
                pageSize,
            },
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Failed to fetch documents" });
    }
};
export const getDocument = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        const { id } = req.params;
        if (!orgId) {
            return res.status(400).json({ success: false, message: "OrgId is required" });
        }
        const doc = await prisma.document.findFirst({
            where: { id, orgId },
        });
        if (!doc) {
            return res.status(404).json({ success: false, message: "Document not found" });
        }
        return res.json({
            success: true,
            data: doc,
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Failed to fetch document" });
    }
};
export const deleteDocument = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        const { id } = req.params;
        if (!orgId) {
            return res.status(400).json({ success: false, message: "OrgId is required" });
        }
        const doc = await prisma.document.findFirst({
            where: { id, orgId },
        });
        if (!doc) {
            return res.status(404).json({ success: false, message: "Document not found" });
        }
        // Optional: Delete from S3 here if needed
        await prisma.document.delete({
            where: { id },
        });
        return res.json({
            success: true,
            message: "Document deleted",
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Failed to delete document" });
    }
};
export const searchDocuments = async (req, res) => {
    try {
        // This would typically call the AI service or a vector DB
        return res.json({
            success: true,
            data: [],
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Search failed" });
    }
};
export const ragQuery = async (req, res) => {
    try {
        // This would typically call the AI service for RAG
        return res.json({
            success: true,
            data: {
                answer: "AI search is currently being initialized. Please try again in a moment.",
            },
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Query failed" });
    }
};
