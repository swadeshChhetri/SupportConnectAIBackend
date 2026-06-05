export class UsageDomainService {
    static async record(params) {
        const { tx, orgId, type, count = 1, meta } = params;
        // 1️⃣ Insert event log
        await tx.usageLog.create({
            data: {
                orgId,
                type,
                count,
                meta: meta ?? {},
            },
        });
        // 2️⃣ Increment aggregate
        switch (type) {
            case "CHAT_MESSAGE":
                await tx.orgUsage.upsert({
                    where: { orgId },
                    create: { orgId, totalMessages: count },
                    update: { totalMessages: { increment: count } },
                });
                break;
            case "AI_QUERY":
                await tx.orgUsage.upsert({
                    where: { orgId },
                    create: { orgId, totalAIQueries: count },
                    update: { totalAIQueries: { increment: count } },
                });
                break;
            case "TICKET_CREATED":
                await tx.orgUsage.upsert({
                    where: { orgId },
                    create: { orgId, totalTickets: count },
                    update: { totalTickets: { increment: count } },
                });
                break;
            case "DOCUMENT_UPLOAD":
                await tx.orgUsage.upsert({
                    where: { orgId },
                    create: { orgId, totalDocuments: count },
                    update: { totalDocuments: { increment: count } },
                });
                break;
        }
    }
}
