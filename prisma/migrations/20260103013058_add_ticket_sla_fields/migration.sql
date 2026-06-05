/*
  Warnings:

  - You are about to drop the column `sender` on the `ChatMessage` table. All the data in the column will be lost.
  - Added the required column `firstResponseDueAt` to the `Ticket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `resolutionDueAt` to the `Ticket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slaFirstResponseMins` to the `Ticket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slaPriority` to the `Ticket` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slaResolutionMins` to the `Ticket` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "MessageSender" AS ENUM ('CUSTOMER', 'AGENT', 'AI');

-- AlterTable
ALTER TABLE "ChatMessage" DROP COLUMN "sender",
ADD COLUMN     "senderId" TEXT,
ADD COLUMN     "senderType" "MessageSender";

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "firstAgentResponseAt" TIMESTAMP(3),
ADD COLUMN     "firstResponseBreached" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "firstResponseDueAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "lastSlaClockStartedAt" TIMESTAMP(3),
ADD COLUMN     "resolutionBreached" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "resolutionDueAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "resolutionTimeConsumedMins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "resolvedAt" TIMESTAMP(3),
ADD COLUMN     "slaFirstResponseMins" INTEGER NOT NULL,
ADD COLUMN     "slaPriority" "TicketPriority" NOT NULL,
ADD COLUMN     "slaResolutionMins" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "ChatMessage_sessionId_createdAt_idx" ON "ChatMessage"("sessionId", "createdAt");
