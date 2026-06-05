// prisma/seed.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const plans = [
    {
      name: "FREE",
      monthlyPrice: 0,
      maxDocuments: 5,
      maxMessages: 500,
      maxTickets: 20,
      maxAgents: 1,
      maxStorageMB: 100,
    },
    {
      name: "PRO",
      monthlyPrice: 4900, // ₹ or cents -> up to you, but consistent
      maxDocuments: 100,
      maxMessages: 10000,
      maxTickets: 500,
      maxAgents: 10,
      maxStorageMB: 10240, // 10 GB
    },
    {
      name: "BUSINESS",
      monthlyPrice: 14900,
      maxDocuments: 1000,
      maxMessages: 100000,
      maxTickets: 5000,
      maxAgents: 50,
      maxStorageMB: 51200, // 50 GB
    },
    {
      name: "ENTERPRISE",
      monthlyPrice: 0, // custom
      maxDocuments: 1000000,
      maxMessages: 10000000,
      maxTickets: 100000,
      maxAgents: 1000,
      maxStorageMB: 1024 * 1024, // 1 TB
    },
  ];

  for (const p of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: p.name },
      update: p,
      create: p,
    });
  }

  console.log("✅ Subscription plans seeded");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
