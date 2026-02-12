/** Structured description block (single object shape to match API schema; no oneOf) */
export interface DescriptionBlock {
  type: "heading" | "paragraph" | "list" | "code";
  text?: string;
  level?: 1 | 2 | 3;
  items?: string[];
  ordered?: boolean;
  code?: string;
  language?: string;
}

export interface StructuredDescription {
  blocks: DescriptionBlock[];
}

export type ContestStatus = "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type TestDifficulty = "EASY" | "MEDIUM" | "HARD";
export type TestFileStatus = "NONE" | "QUEUED" | "GENERATING" | "READY" | "FAILED";

export interface Contest {
  id: string;
  status: ContestStatus;
  name: string;
  description: string | null;
  prdUrl: string | null;
  prdText: string | null;
  organizerId: string;
  rulesJson: any | null;
  startDate: string | null;
  endDate: string | null;
  isTimed: boolean;
  publishedAt: string | null;
  latestCreationJobId?: string | null;
  createdAt: string;
  updatedAt: string;
  chapters?: Chapter[];
  totalChapters?: number;
}

export interface Chapter {
  id: string;
  contestId: string;
  name: string;
  uuid: string;
  order: number;
  description: string | null;
  totalTests: number;
  minPassThreshold: number;
  testFileStatus: TestFileStatus;
  testFileVersion: number;
  testFileS3Key: string | null;
  testFileHash: string | null;
  testFileError: string | null;
  expectations: string | null;
  createdAt: string;
  updatedAt: string;
  tests?: Test[];
}

export interface Test {
  id: string;
  chapterId: string;
  description: string;
  points: number;
  difficulty: TestDifficulty;
  isLockedOnFail: boolean;
  unlockCost: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContestPublishJob {
  id: string;
  contestId: string;
  status: "PENDING" | "GENERATING" | "COMPLETED" | "FAILED";
  totalChapters: number;
  completedChapters: number;
  failedChapters: number;
  startedAt: string | null;
  finishedAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublishStatusResponse {
  contestId: string;
  publishedAt: string | null;
  publishJob: ContestPublishJob | null;
  chapterStatuses: Record<string, number>;
  chapters: {
    id: string;
    uuid: string;
    name: string;
    order: number;
    testFileStatus: TestFileStatus;
    testFileError: string | null;
  }[];
}

export type CreationJobStatus =
  | "PENDING"
  | "GENERATING_RULES"
  | "GENERATING_CHAPTERS"
  | "SAVING_CHAPTERS"
  | "COMPLETED"
  | "FAILED";

export interface ContestCreationJob {
  id: string;
  status: CreationJobStatus;
  currentStep: string | null;
  totalSteps: number;
  completedSteps: number;
  lastError: string | null;
}

export interface CreationStatusResponse {
  creationJob: ContestCreationJob | null;
  chaptersGenerated: number;
  chapters: { id: string; name: string; order: number }[];
}
