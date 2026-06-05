-- AlterTable
ALTER TABLE "ChatSession" ADD COLUMN     "answers" JSONB,
ADD COLUMN     "questionIndex" INTEGER NOT NULL DEFAULT 0;
