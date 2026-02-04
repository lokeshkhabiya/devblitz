import z from "zod";

export const DescriptionBlockSchema = z.object({
    type: z.enum(["heading", "paragraph", "list", "code"]),
    text: z.string().nullable(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
    items: z.array(z.string()).nullable(),
    ordered: z.boolean().nullable(),
    code: z.string().nullable(),
    language: z.string().nullable(),
});

export const StructuredDescriptionSchema = z.object({
    blocks: z.array(DescriptionBlockSchema),
});

export const ChapterDescriptionSchema = z.union([
    z.string(),
    StructuredDescriptionSchema,
]);

export const TestPlanSchema = z.object({
    chapters: z.array(
        z.object({
            name: z.string(),
            description: ChapterDescriptionSchema,
            expectations: z.string(),
            order: z.number(),
            tests: z.array(
                z.object({
                    description: z.string(),
                    points: z.number(),
                    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
                })
            ),
            totalTests: z.number(),
            minPassThreshold: z.number(),
        })
    ),
});

export const ChapterTestsFileBatchSchema = z.object({
    chapters: z.array(
        z.object({
            chapterUuid: z.string(),
            fileContent: z.string(),
        })
    ),
});

export const RulesSchema = z.object({
    contestOverview: z.object({
        name: z.string(),
        description: z.string(),
        objective: z.string(),
    }),
    techStack: z.array(z.string()),
    userRoles: z.array(
        z.object({
            role: z.string(),
            description: z.string(),
        })
    ),
    coreRules: z.array(z.string()),
    schemaExpectations: z.array(
        z.object({
            model: z.string(),
            fields: z.array(
                z.object({
                    name: z.string(),
                    type: z.string(),
                    constraints: z.string().nullable(),
                })
            ),
        })
    ),
    responseFormats: z.object({
        success: z.object({ example: z.string() }),
        error: z.object({ example: z.string() }),
    }),
    statusCodes: z.array(
        z.object({
            name: z.string(),
            code: z.number(),
            description: z.string(),
        })
    ),
    errorMessageFormat: z.string(),
    apiEndpoints: z.array(
        z.object({
            method: z.string(),
            path: z.string(),
            description: z.string(),
            request: z.object({ example: z.string().nullable() }),
            response: z.object({
                success: z.string(),
                errors: z.array(z.string()),
            }),
            roles: z.array(z.string()),
        })
    ),
});
