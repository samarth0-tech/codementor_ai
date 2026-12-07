-- CreateEnum
CREATE TYPE "ExecutionMode" AS ENUM ('STDIN_STDOUT', 'FUNCTION');

-- AlterTable
ALTER TABLE "Problem" ADD COLUMN     "executionMode" "ExecutionMode" NOT NULL DEFAULT 'STDIN_STDOUT',
ADD COLUMN     "functionMetadata" JSONB;

-- CreateTable
CREATE TABLE "ProblemHint" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "model" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'groq',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemHint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProblemHint_userId_problemId_idx" ON "ProblemHint"("userId", "problemId");

-- CreateIndex
CREATE UNIQUE INDEX "ProblemHint_userId_problemId_level_key" ON "ProblemHint"("userId", "problemId", "level");

-- AddForeignKey
ALTER TABLE "ProblemHint" ADD CONSTRAINT "ProblemHint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemHint" ADD CONSTRAINT "ProblemHint_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
