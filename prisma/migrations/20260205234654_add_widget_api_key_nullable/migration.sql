/*
  Warnings:

  - A unique constraint covering the columns `[widgetApiKey]` on the table `Org` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Org" ADD COLUMN     "widgetApiKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Org_widgetApiKey_key" ON "Org"("widgetApiKey");
