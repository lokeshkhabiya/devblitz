import { env } from "@devblitz-v1/env/server";
import { Redis } from "ioredis";

export const redis = new Redis(env.REDIS_URL, {
	tls: env.REDIS_URL?.includes('rediss://') ? {} : undefined,
	maxRetriesPerRequest: null,
	enableReadyCheck: true,
	retryStrategy: (times) => Math.min(times * 50, 2000),
});

export const connection = redis;
export const queueName = env.TEST_GENERATION_QUEUE_NAME?.replace(/:/g, "-") ?? "devblitz-test-generation";
export const prefix = env.BULLMQ_PREFIX ?? "bull";

// Handle Redis connection events
redis.on('connect', () => {
	console.log('[Worker Redis] Connected to Redis server');
});

redis.on('error', (err) => {
	console.error('[Worker Redis] Connection error:', err);
});

redis.on('ready', () => {
	console.log('[Worker Redis] Redis client ready');
});
