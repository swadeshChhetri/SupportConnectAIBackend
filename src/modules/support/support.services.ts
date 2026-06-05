export type SupportService =
  | "account"
  | "billing"
  | "technical"
  | "orders";

export const SUPPORT_CATALOG = {
  account: {
    title: "Account & Login",
  },
  billing: {
    title: "Billing & Payments",
  },
  technical: {
    title: "Technical Issues",
  },
  orders: {
    title: "Orders & Services",
  },
};
