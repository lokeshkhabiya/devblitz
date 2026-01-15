export type ChapterBatchJobPayload = {
	publishJobId: string;
	contestId: string;
	chapterIds: string[];
	chapterUuids: string[];
	testFileVersion: number;
	contextPackRef?: string | null;
};