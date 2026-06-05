/*
  Warnings:

  - You are about to drop the column `customerId` on the `ChatSession` table. All the data in the column will be lost.
  - Added the required column `createdById` to the `ChatSession` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ChatSession" DROP CONSTRAINT "ChatSession_customerId_fkey";

-- AlterTable
ALTER TABLE "ChatSession" DROP COLUMN "customerId",
ADD COLUMN     "createdById" TEXT NOT NULL,
ADD COLUMN     "title" TEXT;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
