// src/utils/usageLog.ts
import { prisma } from "../config/db.js";

export const logUsage = async (
  orgId: string,
  type: "CHAT_MESSAGE" | "AI_QUERY" | "DOCUMENT_UPLOAD" | "VECTOR_UPSERT" | "TICKET_CREATED",
  count = 1,
  meta: Record<string, any> = {}
) => {
  await prisma.usageLog.create({
    data: {
      orgId,
      type,
      count,
      meta,
    },
  });
};
