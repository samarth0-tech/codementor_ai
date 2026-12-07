-- CreateEnum
CREATE TYPE "InterviewFormat" AS ENUM ('MCQ', 'THEORY');

-- AlterTable
ALTER TABLE "Interview" ADD COLUMN     "format" "InterviewFormat" NOT NULL DEFAULT 'MCQ';

-- AlterTable
ALTER TABLE "InterviewAnswer" ADD COLUMN     "isCorrect" BOOLEAN,
ADD COLUMN     "selectedOption" TEXT;

-- AlterTable
ALTER TABLE "InterviewQuestion" ADD COLUMN     "codeLanguage" TEXT,
ADD COLUMN     "codeSnippet" TEXT,
ADD COLUMN     "correctOption" TEXT,
ADD COLUMN     "difficulty" "Difficulty",
ADD COLUMN     "explanation" TEXT,
ADD COLUMN     "options" JSONB,
ADD COLUMN     "topic" TEXT;

-- AlterTable
ALTER TABLE "InterviewReport" ADD COLUMN     "accuracyPercentage" DOUBLE PRECISION,
ADD COLUMN     "correctCount" INTEGER,
ADD COLUMN     "topicBreakdown" JSONB,
ADD COLUMN     "totalCount" INTEGER;
