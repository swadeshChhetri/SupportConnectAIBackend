/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `Org` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "ChatSession" ADD COLUMN     "currentIssue" TEXT;

-- AlterTable
ALTER TABLE "Org" ADD COLUMN     "email" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Org_email_key" ON "Org"("email");
