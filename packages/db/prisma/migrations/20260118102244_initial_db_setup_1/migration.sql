/*
  Warnings:

  - A unique constraint covering the columns `[userContestId,testId]` on the table `TestResult` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,contestId]` on the table `UserContest` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Test" DROP CONSTRAINT "Test_chapterId_fkey";

-- DropForeignKey
ALTER TABLE "TestResult" DROP CONSTRAINT "TestResult_testId_fkey";

-- DropForeignKey
ALTER TABLE "TestResult" DROP CONSTRAINT "TestResult_userContestId_fkey";

-- DropForeignKey
ALTER TABLE "UserContest" DROP CONSTRAINT "UserContest_contestId_fkey";

-- DropForeignKey
ALTER TABLE "UserContest" DROP CONSTRAINT "UserContest_userId_fkey";

-- CreateIndex
CREATE INDEX "Test_chapterId_idx" ON "Test"("chapterId");

-- CreateIndex
CREATE INDEX "TestResult_userContestId_idx" ON "TestResult"("userContestId");

-- CreateIndex
CREATE INDEX "TestResult_testId_idx" ON "TestResult"("testId");

-- CreateIndex
CREATE INDEX "TestResult_timestamp_idx" ON "TestResult"("timestamp");

-- CreateIndex
CREATE INDEX "TestResult_passed_idx" ON "TestResult"("passed");

-- CreateIndex
CREATE UNIQUE INDEX "TestResult_userContestId_testId_key" ON "TestResult"("userContestId", "testId");

-- CreateIndex
CREATE INDEX "UserContest_contestId_idx" ON "UserContest"("contestId");

-- CreateIndex
CREATE INDEX "UserContest_userId_idx" ON "UserContest"("userId");

-- CreateIndex
CREATE INDEX "UserContest_totalPoints_idx" ON "UserContest"("totalPoints");

-- CreateIndex
CREATE UNIQUE INDEX "UserContest_userId_contestId_key" ON "UserContest"("userId", "contestId");

-- AddForeignKey
ALTER TABLE "Test" ADD CONSTRAINT "Test_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserContest" ADD CONSTRAINT "UserContest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserContest" ADD CONSTRAINT "UserContest_contestId_fkey" FOREIGN KEY ("contestId") REFERENCES "Contest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_userContestId_fkey" FOREIGN KEY ("userContestId") REFERENCES "UserContest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;
