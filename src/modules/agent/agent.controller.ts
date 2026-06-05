// src/modules/agent/agent.controller.ts
import type { Request, Response } from "express";
import { getAgentTickets } from "./agent.service.js";

export async function listAgentTickets(req: Request, res: Response) {
  try {
    if (!req.user || !req.user.orgId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { userId, orgId } = req.user; // guaranteed by middleware

    const { status, cursor, limit } = req.query;

    const result = await getAgentTickets({
      agentId: userId,
      orgId,
      status: status as string | undefined,
      cursor: cursor as string | undefined,
      limit: limit ? Number(limit) : 20,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("listAgentTickets error:", err);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
