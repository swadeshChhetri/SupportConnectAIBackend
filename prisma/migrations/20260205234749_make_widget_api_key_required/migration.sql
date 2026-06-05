/*
  Warnings:

  - Made the column `widgetApiKey` on table `Org` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Org" ALTER COLUMN "widgetApiKey" SET NOT NULL;
