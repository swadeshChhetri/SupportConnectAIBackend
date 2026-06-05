
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const enterprisePlan = await prisma.subscriptionPlan.findUnique({
    where: { name: "ENTERPRISE" },
  });

  if (!enterprisePlan) {
    console.error("ENTERPRISE plan not found. Please run seed first.");
    return;
  }

  const orgs = await prisma.org.findMany();
  console.log(`Found ${orgs.length} organizations.`);

  for (const org of orgs) {
    await prisma.subscription.upsert({
      where: { orgId: org.id },
      update: { planId: enterprisePlan.id, expiresAt: new Date("2030-01-01") },
      create: { 
        orgId: org.id, 
        planId: enterprisePlan.id, 
        expiresAt: new Date("2030-01-01"),
        startedAt: new Date()
      },
    });
    console.log(`Updated ${org.name} to ENTERPRISE plan.`);
  }

  console.log("✅ All organizations upgraded to ENTERPRISE plan.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
