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
export var ChatIntent;
(function (ChatIntent) {
    ChatIntent["SMALL_TALK"] = "SMALL_TALK";
    ChatIntent["SERVICE_OVERVIEW"] = "SERVICE_OVERVIEW";
    ChatIntent["KNOWLEDGE_QUERY"] = "KNOWLEDGE_QUERY";
    ChatIntent["SUPPORT_REQUEST"] = "SUPPORT_REQUEST";
    ChatIntent["HUMAN_REQUEST"] = "HUMAN_REQUEST";
})(ChatIntent || (ChatIntent = {}));
/**
 * Context availability after retrieval attempt.
 * This is an INTERNAL signal only.
 */
export var ContextStatus;
(function (ContextStatus) {
    ContextStatus["CONTEXT_AVAILABLE"] = "CONTEXT_AVAILABLE";
    ContextStatus["NO_CONTEXT"] = "NO_CONTEXT";
})(ContextStatus || (ContextStatus = {}));
/**
 * How the AI-service should be invoked.
 * This prevents AI from guessing behavior.
 */
export var AIExecutionMode;
(function (AIExecutionMode) {
    AIExecutionMode["DIRECT"] = "DIRECT";
    AIExecutionMode["RAG"] = "RAG";
})(AIExecutionMode || (AIExecutionMode = {}));
/**
 * Standardized fallback actions.
 * Keeps behavior deterministic.
 */
export var FallbackAction;
(function (FallbackAction) {
    FallbackAction["ASK_CLARIFICATION"] = "ASK_CLARIFICATION";
    FallbackAction["OFFER_AGENT"] = "OFFER_AGENT";
    FallbackAction["CREATE_TICKET"] = "CREATE_TICKET";
})(FallbackAction || (FallbackAction = {}));
