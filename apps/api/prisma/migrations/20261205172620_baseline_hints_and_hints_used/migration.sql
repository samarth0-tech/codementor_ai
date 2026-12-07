-- AlterTable
ALTER TABLE "Problem" ADD COLUMN     "baselineHints" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "hintsUsed" INTEGER NOT NULL DEFAULT 0;
