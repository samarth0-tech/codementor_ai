-- CreateEnum
CREATE TYPE "AssessmentMode" AS ENUM ('PROCTORED', 'AI_PAIR');

-- AlterTable
ALTER TABLE "AssessmentSession" ADD COLUMN     "codeRunsCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "copilotPrompts" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "mode" "AssessmentMode" NOT NULL DEFAULT 'PROCTORED',
ADD COLUMN     "shareToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentSession_shareToken_key" ON "AssessmentSession"("shareToken");
