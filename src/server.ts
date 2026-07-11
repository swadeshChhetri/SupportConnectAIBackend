// src/server.ts
import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import { prisma } from "./config/db.js";

import { createServer } from "http";
import { Server } from "socket.io";
import { setupSocket } from "./sockets/index.js";



const PORT = process.env.PORT || 5003;

async function start() {
  try {
    await prisma.$connect();
    console.log("✅ Prisma connected to DB");

    // Create HTTP server for Express + WebSocket
    const httpServer = createServer(app);

    // Initialize socket.io
    const io = new Server(httpServer, {
      cors: {
        origin: (process.env.FRONTEND_URL || "").split(","),
        methods: ["GET", "POST"],
        credentials: true,
      },
      pingTimeout: 60000, // 60s timeout to handle Render's CPU throttling/network delays
      pingInterval: 25000, // 25s ping interval
      connectionStateRecovery: {}, // Enable session recovery on temporary disconnects
    });

    app.set("io", io);

    // Load your socket handlers
    setupSocket(io);

    // Start server
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on ${PORT}`);
    });
  
  } catch (err) {
    console.error("❌ Failed to start server", err);
    process.exit(1);
  }
}

start();


