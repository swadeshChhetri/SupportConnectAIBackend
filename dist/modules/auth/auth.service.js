import { prisma } from "../../config/db.js";
import { comparePassword, hashPassword } from "../../utils/bcrypt.js";
import { signToken } from "../../utils/jwt.js";
const FREE_PLAN_NAME = "FREE";
export const registerOrgOwnerService = async (data) => {
    const existing = await prisma.user.findUnique({
        where: { email: data.email },
    });
    if (existing) {
        const err = new Error("Email already registered");
        err.status = 400;
        throw err;
    }
    const hashed = await hashPassword(data.password);
    const result = await prisma.$transaction(async (tx) => {
        // 2️⃣ Create Org
        const org = await tx.org.create({
            data: {
                name: data.orgName,
                slug: generateOrgSlug(data.orgName),
                email: data.email
            },
        });
        const user = await tx.user.create({
            data: {
                name: data.name,
                email: data.email,
                passwordHash: hashed, // ✔ correct
                role: "OWNER", // ✔ first user = owner
                orgId: org.id,
                status: "ACTIVE", // ✔ directly active (no invite flow)
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                orgId: true,
            },
        });
        // 1️⃣ Fetch FREE plan
        let freePlan = await tx.subscriptionPlan.findFirst({
            where: { name: FREE_PLAN_NAME },
        });
        if (!freePlan) {
            freePlan = await tx.subscriptionPlan.create({
                data: {
                    name: FREE_PLAN_NAME,
                    monthlyPrice: 0,
                    maxDocuments: 5,
                    maxMessages: 500,
                    maxTickets: 20,
                    maxAgents: 1,
                    maxStorageMB: 100,
                },
            });
        }
        const now = new Date();
        // Free plan: effectively “no expiry” – set far future
        const expiresAt = new Date(now.getTime() + 10 * 365 * 24 * 60 * 60 * 1000); // +10 years
        // 4️⃣ Assign FREE plan to org
        const subscription = await tx.subscription.create({
            data: {
                orgId: org.id,
                planId: freePlan.id,
                startedAt: now,
                expiresAt,
            },
            include: {
                plan: true,
            },
        });
        return { user, org, subscription };
    });
    const token = await signToken({
        userId: result.user.id,
        orgId: result.user.orgId,
        role: result.user.role,
    });
    return {
        user: result.user,
        org: {
            id: result.org.id,
            name: result.org.name,
            slug: result.org.slug,
        },
        token,
    };
};
export const loginService = async (data) => {
    const userRecord = await prisma.user.findUnique({
        where: { email: data.email },
        include: {
            org: true,
        },
    });
    if (!userRecord || !userRecord.passwordHash) {
        const err = new Error("Invalid email or password");
        err.status = 400;
        throw err;
    }
    const ok = await comparePassword(data.password, userRecord.passwordHash);
    if (!ok) {
        const err = new Error("Invalid email or password");
        err.status = 400;
        throw err;
    }
    // 🚫 Block disabled org login
    if (userRecord.role !== "SUPER_ADMIN" &&
        userRecord.org &&
        userRecord.org.status === "DISABLED") {
        const err = new Error("Organization is disabled");
        err.status = 403;
        throw err;
    }
    const token = await signToken({
        userId: userRecord.id,
        orgId: userRecord.orgId ?? null,
        role: userRecord.role,
    });
    return {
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
        token,
    };
};
function generateOrgSlug(name) {
    return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
