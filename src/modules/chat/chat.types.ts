/**
 * Chat control & orchestration types
 * ---------------------------------
 * IMPORTANT:
 * - No UI strings
 * - No AI prompt text
 * - No frontend concerns
 * - Pure backend decision signals
 */

/**
 * High-level intent classification.
 * Owned by backend, NOT AI-service.
 */
export enum ChatIntent {
  SMALL_TALK = "SMALL_TALK",
  SERVICE_OVERVIEW = "SERVICE_OVERVIEW",
  KNOWLEDGE_QUERY = "KNOWLEDGE_QUERY",
  SUPPORT_REQUEST = "SUPPORT_REQUEST",
  HUMAN_REQUEST = "HUMAN_REQUEST",
}

/**
 * Context availability after retrieval attempt.
 * This is an INTERNAL signal only.
 */
export enum ContextStatus {
  CONTEXT_AVAILABLE = "CONTEXT_AVAILABLE",
  NO_CONTEXT = "NO_CONTEXT",
}

/**
 * How the AI-service should be invoked.
 * This prevents AI from guessing behavior.
 */
export enum AIExecutionMode {
  DIRECT = "DIRECT", // No RAG, no vector search
  RAG = "RAG",       // Vector search + context injection
}

/**
 * Result of vector retrieval.
 * Used ONLY for backend decisions.
 */
export interface RetrievalResult {
  contextStatus: ContextStatus;
  sourceCount: number;
}

/**
 * Contract returned by AI-service.
 * AI-service MUST NOT decide control flow.
 */
export interface AIServiceResponse {
  answer: string;
  sourceDocsCount: number;
  latencyMs?: number;
}

/**
 * Internal decision produced by chat orchestration.
 */
export interface ChatDecision {
  intent: ChatIntent;
  executionMode: AIExecutionMode;
  allowAIResponse: boolean;

  /**
   * If false, backend must:
   * - ask clarifying question OR
   * - escalate to agent OR
   * - create ticket
   */
  fallbackRequired: boolean;
}

/**
 * Standardized fallback actions.
 * Keeps behavior deterministic.
 */
export enum FallbackAction {
  ASK_CLARIFICATION = "ASK_CLARIFICATION",
  OFFER_AGENT = "OFFER_AGENT",
  CREATE_TICKET = "CREATE_TICKET",
}

/**
 * Result of fallback resolution.
 */
export interface FallbackResult {
  action: FallbackAction;
  messageToUser?: string; // SAFE, backend-controlled text
}
