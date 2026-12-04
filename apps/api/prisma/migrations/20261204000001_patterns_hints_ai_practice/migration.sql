-- AlterEnum: ProblemStatus
ALTER TYPE "ProblemStatus" ADD VALUE IF NOT EXISTS 'GENERATING';
ALTER TYPE "ProblemStatus" ADD VALUE IF NOT EXISTS 'VALIDATING';
ALTER TYPE "ProblemStatus" ADD VALUE IF NOT EXISTS 'VALIDATION_FAILED';
ALTER TYPE "ProblemStatus" ADD VALUE IF NOT EXISTS 'REVIEW_REQUIRED';
ALTER TYPE "ProblemStatus" ADD VALUE IF NOT EXISTS 'APPROVED';

-- AlterEnum: AiFeature
ALTER TYPE "AiFeature" ADD VALUE IF NOT EXISTS 'PROBLEM_GENERATION';
ALTER TYPE "AiFeature" ADD VALUE IF NOT EXISTS 'PERSONALIZED_HINT';

-- AlterTable: Problem
ALTER TABLE "Problem"
  ADD COLUMN "expectedTimeComplexity" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "expectedSpaceComplexity" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "editorial" TEXT,
  ADD COLUMN "solutionExplanation" TEXT,
  ADD COLUMN "referenceSolution" TEXT,
  ADD COLUMN "referenceLanguage" "Language",
  ADD COLUMN "aiModel" TEXT,
  ADD COLUMN "promptVersion" TEXT,
  ADD COLUMN "generatedAt" TIMESTAMP(3),
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "approvedById" UUID,
  ADD COLUMN "sourceUrl" TEXT,
  ADD COLUMN "license" TEXT,
  ADD COLUMN "attribution" TEXT,
  ADD COLUMN "originalAuthor" TEXT,
  ADD COLUMN "importedAt" TIMESTAMP(3);

-- CreateTable: Pattern
CREATE TABLE "Pattern" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'code',
    "howItWorks" TEXT NOT NULL,
    "whenToUse" TEXT NOT NULL,
    "recognitionTechniques" JSONB NOT NULL,
    "commonMistakes" JSONB NOT NULL,
    "timeComplexity" TEXT NOT NULL,
    "spaceComplexity" TEXT NOT NULL,
    "templates" JSONB NOT NULL,
    "exampleWalkthrough" TEXT NOT NULL,
    "prerequisites" JSONB NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pattern_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Pattern_slug_key" ON "Pattern"("slug");
CREATE UNIQUE INDEX "Pattern_name_key" ON "Pattern"("name");
CREATE INDEX "Pattern_orderIndex_idx" ON "Pattern"("orderIndex");

-- CreateTable: ProblemPattern
CREATE TABLE "ProblemPattern" (
    "problemId" UUID NOT NULL,
    "patternId" UUID NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProblemPattern_pkey" PRIMARY KEY ("problemId","patternId")
);

CREATE INDEX "ProblemPattern_patternId_idx" ON "ProblemPattern"("patternId");
CREATE INDEX "ProblemPattern_patternId_isPrimary_idx" ON "ProblemPattern"("patternId", "isPrimary");

-- CreateTable: ProblemHint
CREATE TABLE "ProblemHint" (
    "id" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "guidingQuestion" TEXT,
    "suggestedAction" TEXT,
    "complexityNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemHint_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProblemHint_problemId_level_key" ON "ProblemHint"("problemId", "level");
CREATE INDEX "ProblemHint_problemId_idx" ON "ProblemHint"("problemId");

-- CreateTable: UserHintProgress
CREATE TABLE "UserHintProgress" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "revealedLevel" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserHintProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserHintProgress_userId_problemId_key" ON "UserHintProgress"("userId", "problemId");
CREATE INDEX "UserHintProgress_userId_idx" ON "UserHintProgress"("userId");

-- CreateTable: PersonalizedHint
CREATE TABLE "PersonalizedHint" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "hintLevel" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "guidingQuestion" TEXT,
    "lineNumbers" JSONB,
    "suggestedNextAction" TEXT NOT NULL,
    "complexityGuidance" TEXT,
    "confidence" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalizedHint_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PersonalizedHint_userId_problemId_createdAt_idx" ON "PersonalizedHint"("userId", "problemId", "createdAt");

-- CreateTable: ProblemGenerationJob
CREATE TABLE "ProblemGenerationJob" (
    "id" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "config" JSONB NOT NULL,
    "totalRequested" INTEGER NOT NULL,
    "generatedCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "problemIds" JSONB NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ProblemGenerationJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProblemGenerationJob_createdById_createdAt_idx" ON "ProblemGenerationJob"("createdById", "createdAt");
CREATE INDEX "ProblemGenerationJob_status_idx" ON "ProblemGenerationJob"("status");

-- CreateTable: ProblemValidationResult
CREATE TABLE "ProblemValidationResult" (
    "id" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "report" JSONB NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProblemValidationResult_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProblemValidationResult_problemId_checkedAt_idx" ON "ProblemValidationResult"("problemId", "checkedAt");

-- CreateTable: UserBookmark
CREATE TABLE "UserBookmark" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBookmark_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserBookmark_userId_problemId_key" ON "UserBookmark"("userId", "problemId");
CREATE INDEX "UserBookmark_userId_createdAt_idx" ON "UserBookmark"("userId", "createdAt");

-- CreateTable: UserProblemNote
CREATE TABLE "UserProblemNote" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProblemNote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserProblemNote_userId_problemId_key" ON "UserProblemNote"("userId", "problemId");

-- CreateTable: UserRevision
CREATE TABLE "UserRevision" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "markedForRevision" BOOLEAN NOT NULL DEFAULT true,
    "intervalDays" INTEGER NOT NULL DEFAULT 1,
    "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "repetitionCount" INTEGER NOT NULL DEFAULT 0,
    "lastReviewedAt" TIMESTAMP(3),
    "nextReviewAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserRevision_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserRevision_userId_problemId_key" ON "UserRevision"("userId", "problemId");
CREATE INDEX "UserRevision_userId_nextReviewAt_idx" ON "UserRevision"("userId", "nextReviewAt");

-- AddForeignKeys
ALTER TABLE "ProblemPattern" ADD CONSTRAINT "ProblemPattern_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProblemPattern" ADD CONSTRAINT "ProblemPattern_patternId_fkey" FOREIGN KEY ("patternId") REFERENCES "Pattern"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProblemHint" ADD CONSTRAINT "ProblemHint_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserHintProgress" ADD CONSTRAINT "UserHintProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserHintProgress" ADD CONSTRAINT "UserHintProgress_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PersonalizedHint" ADD CONSTRAINT "PersonalizedHint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PersonalizedHint" ADD CONSTRAINT "PersonalizedHint_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProblemGenerationJob" ADD CONSTRAINT "ProblemGenerationJob_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProblemValidationResult" ADD CONSTRAINT "ProblemValidationResult_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBookmark" ADD CONSTRAINT "UserBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBookmark" ADD CONSTRAINT "UserBookmark_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserProblemNote" ADD CONSTRAINT "UserProblemNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserProblemNote" ADD CONSTRAINT "UserProblemNote_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRevision" ADD CONSTRAINT "UserRevision_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRevision" ADD CONSTRAINT "UserRevision_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
