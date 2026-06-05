// src/utils/usageLog.ts
import { prisma } from "../config/db.js";
export const logUsage = async (orgId, type, count = 1, meta = {}) => {
    await prisma.usageLog.create({
        data: {
            orgId,
            type,
            count,
            meta,
        },
    });
};
