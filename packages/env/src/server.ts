import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
    server: {
        DATABASE_URL: z.string().min(1),
        BETTER_AUTH_SECRET: z.string().min(32),
        BETTER_AUTH_URL: z.url(),
        CORS_ORIGIN: z.url(),
        NODE_ENV: z
            .enum(["development", "production", "test"])
            .default("development"),
        GOOGLE_CLIENT_ID: z.string().min(1),
        GOOGLE_CLIENT_SECRET: z.string().min(1),
        AWS_ACCESS_KEY_ID: z.string().min(1),
        AWS_SECRET_ACCESS_KEY: z.string().min(1),
        AWS_BUCKET_NAME: z.string().min(1),
        AWS_REGION: z.string().min(1),
        AWS_ENDPOINT: z.url().optional(),
        AWS_FORCE_PATH_STYLE: z.boolean().default(true),
        FIRECRAWL_API_KEY: z.string().min(1),
        OPENAI_API_KEY: z.string().min(1),
        REDIS_URL: z.string().min(1),
        BULLMQ_PREFIX: z.string().optional(),
        TEST_GENERATION_QUEUE_NAME: z
            .string()
            .default("devblitz:test-generation"),
    },
    runtimeEnv: process.env,
    emptyStringAsUndefined: true,
});
