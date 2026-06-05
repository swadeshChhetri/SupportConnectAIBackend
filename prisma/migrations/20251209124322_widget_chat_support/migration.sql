-- DropForeignKey
ALTER TABLE "ChatSession" DROP CONSTRAINT "ChatSession_createdById_fkey";

-- AlterTable
ALTER TABLE "ChatSession" ADD COLUMN     "visitorId" TEXT,
ALTER COLUMN "createdById" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
