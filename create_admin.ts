import { PrismaClient } from "@prisma/client";
import { hashPassword } from "./src/utils/bcrypt.js";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@platform.com";
  const password = "adminpassword";
  const hashed = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
    create: {
      name: "Platform Admin",
      email,
      passwordHash: hashed,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  console.log("✅ Platform Admin created:", user.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
