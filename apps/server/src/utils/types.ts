import z from "zod"; 

export const createContestSchema = z.object({
	name: z.string().min(1),
	description: z.string(),
	prdUrl: z.string().optional(),
	startDate: z.string().optional(),
	endDate: z.string().optional(),
	isTimed: z.string().optional(),
});

export const updateContestSchema = z.object({
	name: z.string().min(1).optional(),
	description: z.string().optional(),
	prdUrl: z.string().optional(),
	startDate: z.string().optional(),
	endDate: z.string().optional(),
	isTimed: z.string().optional(),
	status: z.enum(["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]).optional(),
	chapters: z.array(z.object({
		id: z.string(),
		name: z.string().min(1),
		description: z.string().optional(),
		order: z.number(),
		totalTests: z.number(),
		minPassThreshold: z.number(),
		tests: z.array(z.object({
			id: z.string(),
			description: z.string().min(1),
			points: z.number(),
			difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
		})),
	})).optional(),
});