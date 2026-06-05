// src/modules/chat/chat.controller.ts
import type { Request, Response } from "express";
import { getUserChatSessions, getSingleSession, getPaginatedMessages } from "./chat.service.js";

/**
 * (Deprecated) — Do NOT use if you're using socket messaging.
 * Keeping only for backward compatibility.
 */
export const sendChatMessage = async (req: Request, res: Response) => {
  return res.status(410).json({
    success: false,
    message: "REST messaging is disabled. Use Socket.IO instead."
  });
};

/**
 * Admin sidebar sessions list
 */
export const listSessions = async (req: Request, res: Response) => {
  const sessions = await getUserChatSessions(req.user!);
  return res.json({ success: true, sessions });
};

/**
 * Admin opens a chat → load session info (NOT messages)
 */
export const getSessionDetails = async (req: Request, res: Response) => {
  const session = await getSingleSession(req.params.sessionId, req.user!);

  if (!session) {
    return res.status(404).json({ success: false, message: "Session not found or access denied" });
  }

  return res.json({ success: true, session });
};

/**
 * Optional: paginated message history for infinite scroll
 */
export const getSessionMessages = async (req: Request, res: Response) => {
  const { sessionId } = req.params;
  const { cursor } = req.query;

  const data = await getPaginatedMessages(sessionId, cursor ? String(cursor) : undefined);

  return res.json({ success: true, ...data });
};
