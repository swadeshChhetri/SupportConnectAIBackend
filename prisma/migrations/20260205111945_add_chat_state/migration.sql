-- CreateEnum
CREATE TYPE "ChatState" AS ENUM ('IDLE', 'IN_SERVICE', 'TICKET_CREATED', 'AGENT_HANDOVER');

-- AlterTable
ALTER TABLE "ChatSession" ADD COLUMN     "state" "ChatState" NOT NULL DEFAULT 'IDLE';
