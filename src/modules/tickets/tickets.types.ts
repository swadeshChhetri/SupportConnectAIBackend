export type CreateTicketInput = {
  subject: string;
  description: string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  sessionId: string;
  serviceType: string;
  answers?: any;
};

export type UpdateTicketInput = {
  status?: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  userId?: string;
};
