// src/app.ts
import express from "express";
import cors from "cors";
import chatRoutes from "./modules/chat/chat.routes.js"
import authRoutes from "./modules/auth/auth.routes.js";
import widgetRoutes from "./modules/widget/widget.routes.js"; 
import ticketRoutes from "./modules/tickets/tickets.routes.js";
import testRoutes from "./modules/test/test.routes.js";
import documentRoutes from "./modules/documents/documents.routes.js";
import subscriptionRoutes from "./modules/subscriptions/subscriptions.routes.js"
import analyticsRoutes from "./modules/analytics/analytics.routes.js"
import agentRoutes from "./modules/agent/agent.routes.js"
import membersRoutes from "./modules/members/members.routes.js"
import orgRoutes from "./modules/orgs/orgs.routes.js"

const app = express();

// Allow frontend + widget
app.use(
  cors({
    origin: (process.env.FRONTEND_URL || "").split(","),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-widget-key"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }))

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/org/members", membersRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/widget", widgetRoutes);
app.use("/api/test", testRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/platform", orgRoutes);

export default app;


