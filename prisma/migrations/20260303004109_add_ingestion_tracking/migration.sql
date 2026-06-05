-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "ingestionStep" TEXT,
ADD COLUMN     "vectorCount" INTEGER;

-- CreateTable
CREATE TABLE "DocumentIngestionLog" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "step" TEXT NOT NULL,
    "message" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentIngestionLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DocumentIngestionLog_documentId_idx" ON "DocumentIngestionLog"("documentId");

-- AddForeignKey
ALTER TABLE "DocumentIngestionLog" ADD CONSTRAINT "DocumentIngestionLog_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
