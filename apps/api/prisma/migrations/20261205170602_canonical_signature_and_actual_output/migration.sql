-- AlterTable
ALTER TABLE "Problem" ADD COLUMN     "functionName" TEXT,
ADD COLUMN     "parameters" JSONB,
ADD COLUMN     "returnType" TEXT;

-- AlterTable
ALTER TABLE "SubmissionResult" ADD COLUMN     "actualOutput" TEXT;
