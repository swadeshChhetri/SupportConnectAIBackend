import bcrypt from "bcryptjs";
import { prisma } from "../../config/db.js";
import { Role } from "@prisma/client";
// import bcrypt from "bcrypt";

function requireManagePermission(role: string) {
  if (role !== "OWNER" && role !== "ADMIN") {
    const err: any = new Error("Insufficient permissions");
    err.status = 403;
    throw err;
  }
}

export const getOrgMembersService = async (orgId: string) => {
  return prisma.user.findMany({
    where: {
      orgId,
      role: { in: ["OWNER", "ADMIN", "AGENT"] },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
};

export const getOrgAgentsService = async (orgId: string) => {
  return prisma.user.findMany({
    where: {
      orgId,
      role: { in: ["AGENT"] },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
};

// ----------------------------------------
// Invite
// ----------------------------------------

export const inviteMemberService = async ({
  orgId,
  requesterRole,
  email,
  name,
}: {
  orgId: string;
  requesterRole: string;
  email: string;
  name?: string;
}) => {
  requireManagePermission(requesterRole);

  console.log("Printing all the data inside the service request", orgId, requesterRole, email, name)

  if (!email) {
    const err: any = new Error("Email is required");
    err.status = 400;
    throw err;
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const err: any = new Error("Email already exists");
    err.status = 400;
    throw err;
  }

  // 🔒 Enforce subscription limits
  const subscription = await prisma.subscription.findUnique({
    where: { orgId },
    include: { plan: true },
  });

  if (!subscription) {
    const err: any = new Error("No active subscription");
    err.status = 403;
    throw err;
  }

  const agentCount = await prisma.user.count({
    where: {
      orgId,
      role: "AGENT",
    },
  });

  console.log("🧮 AGENT LIMIT CHECK", {
    agentCount,
    maxAgents: subscription.plan.maxAgents,
  });


  if (agentCount >= subscription.plan.maxAgents) {
    const err: any = new Error("Agent limit reached for your plan");
    err.status = 403;
    throw err;
  }

  // 🔐 TEMP PASSWORD FLOW
  const tempPassword = process.env.TEMP_INVITE_PASSWORD;
  if (!tempPassword) {
    throw new Error("TEMP_INVITE_PASSWORD not configured");
  }

  const hashedPassword = await bcrypt.hash(tempPassword, 10);

  return prisma.user.create({
    data: {
      email,
      name: name || email.split("@")[0],
      role: "AGENT",
      status: "ACTIVE",
      orgId,
      passwordHash: hashedPassword,
    },
  });
};

// ----------------------------------------
// Update Role
// ----------------------------------------

export const updateMemberRoleService = async ({
  orgId,
  requesterRole,
  memberId,
  newRole,
}: {
  orgId: string;
  requesterRole: string;
  memberId: string;
  newRole: string;
}) => {
  requireManagePermission(requesterRole);

  const member = await prisma.user.findFirst({
    where: { id: memberId, orgId },
  });

  if (!member) {
    const err: any = new Error("Member not found");
    err.status = 404;
    throw err;
  }

  if (member.role === "OWNER") {
    const err: any = new Error("Cannot modify OWNER role");
    err.status = 403;
    throw err;
  }

  return prisma.user.update({
    where: { id: memberId },
    data: { role: newRole as Role },
  });
};

// ----------------------------------------
// Delete Member
// ----------------------------------------

export const deleteMemberService = async ({
  orgId,
  requesterRole,
  memberId,
}: {
  orgId: string;
  requesterRole: string;
  memberId: string;
}) => {
  requireManagePermission(requesterRole);

  const member = await prisma.user.findFirst({
    where: { id: memberId, orgId },
  });

  if (!member) {
    const err: any = new Error("Member not found");
    err.status = 404;
    throw err;
  }

  if (member.role === "OWNER") {
    const err: any = new Error("Cannot delete OWNER");
    err.status = 403;
    throw err;
  }

  await prisma.user.delete({ where: { id: memberId } });
};
