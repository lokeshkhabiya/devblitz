export type ContestStatus = "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type TestDifficulty = "EASY" | "MEDIUM" | "HARD";
export type TestFileStatus = "NONE" | "QUEUED" | "GENERATING" | "READY" | "FAILED";

export interface ParticipantStatus {
  contest: {
    id: string;
    name: string;
    description: string | null;
    status: ContestStatus;
    startDate: string | null;
    endDate: string | null;
    rulesJson: unknown;
    isTimed: boolean;
  };
  participant: {
    totalScore: number;
    rank: number;
    totalParticipants: number;
    chaptersCompleted: number;
    totalChapters: number;
  };
  chapters: ChapterProgress[];
  recentSubmissions: RecentSubmission[];
}

export interface ChapterProgress {
  id: string;
  uuid: string;
  name: string;
  order: number;
  description: string | null;
  totalTests: number;
  passedTests: number;
  earnedPoints: number;
  maxPoints: number;
  status: "locked" | "in-progress" | "completed";
  isUnlocked: boolean;
  minPassThreshold: number;
  testFileStatus: TestFileStatus;
}

export interface TestCaseResult {
  testId: string;
  testNumber: number;
  description: string;
  status: "not-attempted" | "passed" | "failed-locked" | "failed-unlocked";
  points: number;
  earnedPoints: number;
  difficulty: TestDifficulty;
  attempts: number;
  failureDetails?: string;
  duration?: number;
  isLockedOnFail: boolean;
  unlockCost: number;
  viewed: boolean;
}

export interface SubmissionResponse {
  submissionId: string;
  score: number;
  maxScore: number;
  percentage: number;
  rank: number;
  totalParticipants: number;
  submittedAt: string;
  improvement?: {
    previousScore: number;
    scoreDelta: number;
    previousRank: number;
    rankDelta: number;
  };
  chapterStatus: "in_progress" | "completed";
  testsResults: TestCaseResult[];
}

export interface RecentSubmission {
  id: string;
  contestId: string;
  contestName: string;
  chapterId: string;
  chapterName: string;
  chapterUuid: string;
  score: number;
  maxScore: number;
  percentage: number;
  submittedAt: string;
  passedTests: number;
  totalTests: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: string | null;
}

export interface Contest {
  id: string;
  name: string;
  description: string | null;
  status: ContestStatus;
  startDate: string | null;
  endDate: string | null;
  organizerId: string;
  rulesJson: unknown;
  isTimed: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  totalChapters?: number;
  totalParticipants?: number;
  isJoined?: boolean;
  userProgress?: {
    totalPoints: number;
    currentChapter: number;
    rank: number;
  };
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  totalPoints: number;
  chaptersCompleted: number;
  lastUpdated: string;
  isCurrentUser?: boolean;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  currentUserEntry?: LeaderboardEntry;
}

export interface DashboardStats {
  totalPoints: number;
  rank: number;
  contestsJoined: number;
  chaptersCompleted: number;
  totalChapters: number;
  averageScore: number;
  bestRank: number;
}

export interface ChapterDetail {
  id: string;
  uuid: string;
  contestId: string;
  name: string;
  order: number;
  description: string | null;
  totalTests: number;
  minPassThreshold: number;
  testFileS3Key: string | null;
  testFileStatus: TestFileStatus;
  expectations: string | null;
  tests: TestInfo[];
  userProgress?: {
    passedTests: number;
    earnedPoints: number;
    maxPoints: number;
    totalScore: number;
    isUnlocked?: boolean;
  } | null;
  contest?: {
    id: string;
    status: string;
    rulesJson?: unknown;
  };
}

export interface TestInfo {
  id: string;
  chapterId: string;
  testNumber: number;
  description: string;
  points: number;
  difficulty: TestDifficulty;
  isLockedOnFail: boolean;
  unlockCost: number;
  // User-specific result data (when fetched with auth)
  status?: "not-attempted" | "passed" | "failed-locked" | "failed-unlocked";
  earnedPoints?: number;
  attempts?: number;
  failureDetails?: string | object | null;
  viewed?: boolean;
}

export interface UnlockTestResponse {
  success: boolean;
  testResult: TestCaseResult;
  newBalance: number;
  message: string;
}
