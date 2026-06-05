// import { prisma } from "../src/config/db";
// import { prisma } from "../src/config/db";
import { prisma } from "../src/config/db.js";
import { hashPassword } from "../src/utils/bcrypt.js";

async function main() {
  const email = "admin@platform.com";
  const password = "StrongPassword123";

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    console.log("SUPER_ADMIN already exists");
    return;
  }

  const hashed = await hashPassword(password);

  await prisma.user.create({
    data: {
      name: "Platform Admin",
      email,
      passwordHash: hashed,
      role: "SUPER_ADMIN",
      orgId: null,
      status: "ACTIVE",
    },
  });

  console.log("SUPER_ADMIN created");
}

main().finally(() => prisma.$disconnect());