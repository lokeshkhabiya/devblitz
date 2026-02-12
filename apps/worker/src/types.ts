export type ChapterBatchJobPayload = {
	publishJobId: string;
	contestId: string;
	chapterIds: string[];
	chapterUuids: string[];
	testFileVersion: number;
	contextPackRef?: string | null;
};

export type ContestCreationJobPayload = {
	creationJobId: string;
	contestId: string;
	prdText: string;
	name: string;
	description: string;
};