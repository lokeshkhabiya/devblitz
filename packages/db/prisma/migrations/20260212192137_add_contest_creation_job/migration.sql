-- CreateEnum
CREATE TYPE "CreationJobStatus" AS ENUM ('PENDING', 'GENERATING_RULES', 'GENERATING_CHAPTERS', 'SAVING_CHAPTERS', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "Contest" ADD COLUMN     "latestCreationJobId" TEXT;

-- CreateTable
CREATE TABLE "ContestCreationJob" (
    "id" TEXT NOT NULL,
    "contestId" TEXT NOT NULL,
    "status" "CreationJobStatus" NOT NULL DEFAULT 'PENDING',
    "currentStep" TEXT,
    "totalSteps" INTEGER NOT NULL DEFAULT 3,
    "completedSteps" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContestCreationJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContestCreationJob_contestId_idx" ON "ContestCreationJob"("contestId");

-- AddForeignKey
ALTER TABLE "ContestCreationJob" ADD CONSTRAINT "ContestCreationJob_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
