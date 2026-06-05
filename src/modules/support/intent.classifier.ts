// src/modules/support/intent.classifier.js

export type Intent =
  | "greeting"
  | "ask_capabilities"

  // High-level (keep for backward compatibility)
  | "support_account"
  | "support_billing"
  | "support_technical"
  | "support_orders"

  // 👇 NEW granular intents (required)
  | "support_account_cant_login"
  | "support_account_forgot_password"
  | "support_account_account_locked"

  | "support_billing_payment_failed"
  | "support_billing_incorrect_charge"

  | "support_technical_feature_not_working"

  | "human_request"
  | "unknown";


export function classifyIntent(text: string): Intent {
  const t = text.toLowerCase().trim();

  /* ---------------- GREETING ---------------- */
  if (/^(hi|hello|hey|greetings|good\s+(morning|afternoon|evening))\b/.test(t)) {
    return "greeting";
  }

  /* ---------------- CAPABILITIES ---------------- */
  if (
    /(what.*(can you|do you|help with|services)|how can you help|what do you provide|capabilities)/.test(t)
  ) {
    return "ask_capabilities";
  }

  /* ---------------- ACCOUNT (SPECIFIC FIRST) ---------------- */
  if (/(can't log in|cannot log in|login failed|invalid credentials)/.test(t)) {
    return "support_account_cant_login";
  }

  if (/(forgot password|reset password)/.test(t)) {
    return "support_account_forgot_password";
  }

  if (/(account locked|too many attempts|locked out)/.test(t)) {
    return "support_account_account_locked";
  }

  /* ---------------- BILLING ---------------- */
  if (/(payment failed|card declined|transaction failed)/.test(t)) {
    return "support_billing_payment_failed";
  }

  if (/(wrong charge|incorrect charge|charged twice|overcharged)/.test(t)) {
    return "support_billing_incorrect_charge";
  }

  /* ---------------- TECH ---------------- */
  if (/(not working|bug|broken|crash|error)/.test(t)) {
    return "support_technical_feature_not_working";
  }

  /* ---------------- HUMAN ---------------- */
  if (/(human|agent|talk to someone|real person)/.test(t)) {
    return "human_request";
  }

  /* ---------------- FALLBACK (KEEP OLD) ---------------- */
  if (/(account|login|password|profile)/.test(t)) {
    return "support_account";
  }

  if (/(payment|billing|invoice|refund)/.test(t)) {
    return "support_billing";
  }

  if (/(technical|issue|problem|error)/.test(t)) {
    return "support_technical";
  }

  if (/(order|delivery|shipping|product)/.test(t)) {
    return "support_orders";
  }

  return "unknown";
}