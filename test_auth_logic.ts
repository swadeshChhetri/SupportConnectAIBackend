import { prisma } from "./src/config/db.js";
import { comparePassword } from "./src/utils/bcrypt.js";
import { signToken } from "./src/utils/jwt.js";

async function simulateLogin(email: string, password: "adminpassword") {
  const userRecord = await prisma.user.findUnique({
    where: { email },
    include: {
      org: true,
    },
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  const ok = await comparePassword(password, userRecord.passwordHash);
  if (!ok) {
    throw new Error("Invalid password");
  }

  console.log("Logged in user:", {
    id: userRecord.id,
    role: userRecord.role,
    org: userRecord.org,
  });

  // This is where it would crash if we don't handle null org
  try {
    const result = {
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        role: userRecord.role,
      },
      org: userRecord.org ? {
        id: userRecord.org.id,
        name: userRecord.org.name,
        email: userRecord.org.email,
        slug: userRecord.org.slug,
        widgetApiKey: userRecord.org.widgetApiKey,
      } : null,
      token: await signToken({
        userId: userRecord.id,
        orgId: userRecord.orgId ?? "",
        role: userRecord.role,
      }),
    };
    console.log("Login result (with manual fix):", result);
  } catch (err) {
    console.error("Login crashed during result formatting:", err.message);
  }
}

async function simulateMe(userId: string, orgId: string | null) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });

    console.log("Found user:", user);

    // This is where it would crash if orgId is null
    console.log("Trying to find org with id:", orgId);
    if (orgId) {
      const org = await prisma.org.findUnique({
        where: { id: orgId },
        select: { id: true, name: true, email: true, slug: true, widgetApiKey: true, createdAt: true },
      });
      console.log("Found org:", org);
    } else {
      console.log("Skipping org findUnique because orgId is null");
    }
  } catch (err) {
    console.error("Me controller crashed:", err.message);
  }
}

async function main() {
  const email = "admin@platform.com";
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    await simulateLogin(email, "adminpassword");
    await simulateMe(user.id, user.orgId);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
