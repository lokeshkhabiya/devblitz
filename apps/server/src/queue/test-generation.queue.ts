import { Queue } from "bullmq";
import { env } from "@devblitz-v1/env/server";
import { Redis } from "ioredis";

export const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
	tls: process.env.REDIS_URL?.includes('rediss://') ? {} : undefined,
	maxRetriesPerRequest: null,
	enableReadyCheck: true,
	retryStrategy: (times) => Math.min(times * 50, 2000),
});

const connection = redis;
const queueName = env.TEST_GENERATION_QUEUE_NAME?.replace(/:/g, "-") ?? "devblitz-test-generation";
const prefix = env.BULLMQ_PREFIX ?? "bull";

export type ChapterBatchJobPayload = {
  publishJobId: string;
  contestId: string;
  chapterIds: string[];
  chapterUuids: string[];
  testFileVersion: number;
  contextPackRef?: string | null;
};

export const testGenerationQueue = new Queue<ChapterBatchJobPayload>(queueName, {
  connection,
  prefix,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Handle Redis connection events
redis.on('connect', () => {
    console.log('[Redis] Connected to Redis server');
});

redis.on('error', (err) => {
    console.error('[Redis] Connection error:', err);
});

redis.on('ready', () => {
    console.log('[Redis] Redis client ready');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('[Redis] Closing Redis connection...');
    await testGenerationQueue.close();
    await redis.quit();
});

process.on('SIGINT', async () => {
    console.log('[Redis] Closing Redis connection...');
    await testGenerationQueue.close();
    await redis.quit();
});
