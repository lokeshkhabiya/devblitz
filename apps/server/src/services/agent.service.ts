import {
    createOpenAI,
    type OpenAIResponsesProviderOptions,
} from "@ai-sdk/openai";
import { env } from "@devblitz-v1/env/server";
import { generateObject } from "ai";
import {
    ChapterTestsFileBatchSchema,
    RulesSchema,
    TestPlanSchema,
} from "../utils/schemas";
import { flattenChapterDescriptionForPrompt } from "../utils/description";
import {
    buildContestContextPack,
    generateChapterBatchTestsPrompt,
    generateContestChaptersPrompt,
    generateContestRulesPrompt,
} from "../utils/prompts";

export type ChapterBatchInput = {
    chapterUuid: string;
    name: string;
    description?: string | null;
    order: number;
    tests: {
        description: string;
        points: number;
        difficulty: "EASY" | "MEDIUM" | "HARD";
    }[];
};

export type GeneratedChapterTestFile = {
    chapterUuid: string;
    fileContent: string;
};

const openaiClient = createOpenAI({
    apiKey: env.OPENAI_API_KEY,
});

const model = openaiClient("gpt-5-mini");

export const generateContestChapters = async (
    rulesJson: object,
    prdText: string,
    name: string,
    description: string
) => {
    try {
        const { object: chapters } = await generateObject({
            model: model,
            prompt: generateContestChaptersPrompt(JSON.stringify(rulesJson), prdText, name, description),
            schema: TestPlanSchema,
            providerOptions: {
                openai: {
                    serviceTier: "priority",
                } as OpenAIResponsesProviderOptions,
            },
        });
        return chapters;
    } catch (error) {
        console.error("Error while generating contest chapters:", error);
        throw error;
    }
};

export const buildContextPackForContest = (params: {
    prdText: string;
    name: string;
    description?: string | null;
}) => {
    return buildContestContextPack({
        contestName: params.name,
        contestDescription: params.description ?? undefined,
        prdText: params.prdText,
    });
};

export const generateChapterTestFilesBatch = async (params: {
    contextPack: string;
    chapters: ChapterBatchInput[];
}): Promise<GeneratedChapterTestFile[]> => {
    const { contextPack, chapters } = params;

    if (!chapters.length) {
        return [];
    }

    try {
        const prompt = generateChapterBatchTestsPrompt({
            contextPack,
            chapters: chapters.map(({ description, ...rest }) => ({
                ...rest,
                description: flattenChapterDescriptionForPrompt(description ?? "") || "",
            })),
        });

        const { object } = await generateObject({
            model,
            prompt,
            schema: ChapterTestsFileBatchSchema,
            providerOptions: {
                openai: {
                    serviceTier: "priority",
                } as OpenAIResponsesProviderOptions,
            },
        });

        const requestedUuids = new Set(chapters.map(({ chapterUuid }) => chapterUuid));
		const results: GeneratedChapterTestFile[] = [];

		for (const ch of object.chapters) {
			if (!requestedUuids.has(ch.chapterUuid)) continue;
      		if (!ch.fileContent || !ch.fileContent.trim()) continue;

            results.push({
                chapterUuid: ch.chapterUuid,
                fileContent: ch.fileContent,
            });
        }

        return results;
    } catch (error) {
        console.error("Error while generating chapter test files batch", error);
        throw error;
    }
};

export const generateContestRules = async (
    prdText: string,
    name: string,
    description: string
) => {
    try {
        const { object: rules } = await generateObject({
            model: model,
            prompt: generateContestRulesPrompt(prdText, name, description),
            schema: RulesSchema,
        });
        return rules;
    } catch (error) {
        console.error("Error generating rules:", error);
        throw error;
    }
};