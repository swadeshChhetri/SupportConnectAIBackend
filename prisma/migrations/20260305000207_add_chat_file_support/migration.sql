-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN     "fileName" TEXT,
ADD COLUMN     "fileType" TEXT,
ADD COLUMN     "fileUrl" TEXT,
ALTER COLUMN "text" DROP NOT NULL;
