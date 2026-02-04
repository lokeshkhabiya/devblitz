import type {
  ChapterProgress,
  TestCaseResult,
  Achievement,
  RecentSubmission,
} from "@/types/participant";

/**
 * Check if a chapter is unlocked based on previous chapter progress
 * Chapter 1 is always unlocked when contest starts
 * Chapters 2+: Previous chapter must meet minPassThreshold (default 80%)
 */
export function isChapterUnlocked(
  chapterOrder: number,
  chapters: ChapterProgress[],
  currentChapter: number
): boolean {
  // Chapter 1 always unlocked when contest starts
  if (chapterOrder === 1) return true;

  // Chapters 2+: Previous chapter must meet threshold
  const previousChapter = chapters.find((c) => c.order === chapterOrder - 1);
  if (!previousChapter) return false;

  // Check if previous chapter meets the pass threshold
  const passRate =
    previousChapter.totalTests > 0
      ? (previousChapter.passedTests / previousChapter.totalTests) * 100
      : 0;

  return passRate >= previousChapter.minPassThreshold;
}

/**
 * Calculate chapter progress status
 */
export function calculateChapterProgress(
  chapter: ChapterProgress,
  isUnlocked: boolean
): ChapterProgress["status"] {
  if (!isUnlocked) return "locked";

  const passRate =
    chapter.totalTests > 0
      ? (chapter.passedTests / chapter.totalTests) * 100
      : 0;

  if (passRate >= chapter.minPassThreshold && chapter.passedTests === chapter.totalTests) {
    return "completed";
  }

  if (chapter.passedTests > 0) {
    return "in-progress";
  }

  return "in-progress"; // Unlocked but not started
}

/**
 * Determine test case status based on test result
 */
export function getTestCaseStatus(
  testResult: TestCaseResult | undefined
): TestCaseResult["status"] {
  if (!testResult) return "not-attempted";

  if (testResult.status === "passed") return "passed";

  // Failed test
  if (testResult.isLockedOnFail && !testResult.viewed) {
    return "failed-locked";
  }

  return "failed-unlocked";
}

/**
 * Format submission timestamp to relative time
 */
export function formatSubmissionTime(timestamp: string): string {
  const now = new Date();
  const submittedAt = new Date(timestamp);
  const diffInSeconds = Math.floor((now.getTime() - submittedAt.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }

  // Format as date for older submissions
  return submittedAt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: submittedAt.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

/**
 * Format absolute timestamp
 */
export function formatAbsoluteTime(timestamp: string): string {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Check achievement eligibility based on submissions
 */
export function checkAchievements(submissions: RecentSubmission[]): Achievement[] {
  const achievements: Achievement[] = [];

  // First Blood: First submission ever
  if (submissions.length === 1) {
    achievements.push({
      id: "first-blood",
      name: "First Blood",
      description: "Made your first submission",
      icon: "🎯",
      earnedAt: submissions[0]?.submittedAt || null,
    });
  }

  // Perfect Score: Any submission with 100%
  const perfectScores = submissions.filter((s) => s.percentage === 100);
  if (perfectScores.length > 0) {
    achievements.push({
      id: "perfect-score",
      name: "Perfect Score",
      description: "Achieved 100% on a chapter",
      icon: "⭐",
      earnedAt: perfectScores[0]?.submittedAt || null,
    });
  }

  // Speed Demon: 3+ submissions in one day
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);
  const recentSubmissions = submissions.filter(
    (s) => new Date(s.submittedAt) > oneDayAgo
  );
  if (recentSubmissions.length >= 3) {
    achievements.push({
      id: "speed-demon",
      name: "Speed Demon",
      description: "Made 3+ submissions in 24 hours",
      icon: "⚡",
      earnedAt: recentSubmissions[0]?.submittedAt || null,
    });
  }

  // Persistent: 10+ total submissions
  if (submissions.length >= 10) {
    achievements.push({
      id: "persistent",
      name: "Persistent",
      description: "Made 10+ submissions",
      icon: "💪",
      earnedAt: submissions[9]?.submittedAt || null,
    });
  }

  // Comeback Kid: Improved score by 30%+ on a chapter
  const chapterSubmissions = new Map<string, RecentSubmission[]>();
  submissions.forEach((s) => {
    const key = `${s.contestId}-${s.chapterId}`;
    if (!chapterSubmissions.has(key)) {
      chapterSubmissions.set(key, []);
    }
    chapterSubmissions.get(key)!.push(s);
  });

  for (const [, subs] of chapterSubmissions) {
    if (subs.length >= 2) {
      const sorted = [...subs].sort(
        (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
      );
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      if (first && last && last.percentage - first.percentage >= 30) {
        achievements.push({
          id: "comeback-kid",
          name: "Comeback Kid",
          description: "Improved score by 30%+ on a chapter",
          icon: "🔥",
          earnedAt: last.submittedAt,
        });
        break; // Only award once
      }
    }
  }

  return achievements;
}

/**
 * Format contest countdown display
 */
export function getCountdownDisplay(startDate: Date): string {
  const now = new Date();
  const diffInMs = startDate.getTime() - now.getTime();

  if (diffInMs <= 0) {
    return "Started";
  }

  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInDays > 0) {
    return `Starts in ${diffInDays}d ${diffInHours % 24}h`;
  }

  if (diffInHours > 0) {
    return `Starts in ${diffInHours}h ${diffInMinutes % 60}m`;
  }

  if (diffInMinutes > 0) {
    return `Starts in ${diffInMinutes}m`;
  }

  return `Starts in ${diffInSeconds}s`;
}

/**
 * Get contest status badge color
 */
export function getContestStatusColor(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "bg-green-500/10 text-green-500";
    case "UPCOMING":
      return "bg-blue-500/10 text-blue-500";
    case "COMPLETED":
      return "bg-gray-500/10 text-gray-500";
    case "DRAFT":
      return "bg-yellow-500/10 text-yellow-500";
    case "CANCELLED":
      return "bg-red-500/10 text-red-500";
    default:
      return "bg-gray-500/10 text-gray-500";
  }
}

/**
 * Get test difficulty badge color
 */
export function getTestDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case "EASY":
      return "bg-green-500/10 text-green-500 border-border";
    case "MEDIUM":
      return "bg-yellow-500/10 text-yellow-500 border-border";
    case "HARD":
      return "bg-red-500/10 text-red-500 border-border";
    default:
      return "bg-gray-500/10 text-gray-500 border-border";
  }
}

/**
 * Calculate progress percentage
 */
export function calculateProgressPercentage(current: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((current / total) * 100);
}

/**
 * Format points display with abbreviation
 */
export function formatPoints(points: number): string {
  if (points >= 1000) {
    return `${(points / 1000).toFixed(1)}k`;
  }
  return points.toString();
}

/**
 * Check if contest has started
 */
export function hasContestStarted(startDate: string | null): boolean {
  if (!startDate) return true; // If no start date, assume started
  return new Date(startDate) <= new Date();
}

/**
 * Check if contest has ended
 */
export function hasContestEnded(endDate: string | null): boolean {
  if (!endDate) return false; // If no end date, assume not ended
  return new Date(endDate) <= new Date();
}

/**
 * Get chapter completion percentage
 */
export function getChapterCompletionPercentage(
  passedTests: number,
  totalTests: number
): number {
  return calculateProgressPercentage(passedTests, totalTests);
}
