import { prisma } from './../../config/db.js';
export const updateDocumentIngestionStatus = async (req, res) => {
    try {
        const { documentId, step, status, vectorCount, error } = req.body;
        await prisma.document.update({
            where: { id: documentId },
            data: {
                status,
                ingestionStep: step,
                vectorCount: vectorCount ?? undefined,
                errorMessage: error ?? undefined,
            },
        });
        await prisma.documentIngestionLog.create({
            data: {
                documentId,
                step,
                message: error ?? null,
                metadata: {
                    vectorCount,
                    status, // Moving status to metadata so it's still preserved in logs if needed
                },
            },
        });
        return res.json({ success: true });
    }
    catch (err) {
        console.error("Ingestion status update failed:", err);
        return res.status(500).json({ success: false });
    }
};
