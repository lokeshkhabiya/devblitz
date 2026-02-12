import "dotenv/config";
import { Worker, Job, QueueEvents, Queue } from "bullmq";
import { createHash } from "crypto";
import prisma from "@devblitz-v1/db";
import { uploadTestFileToS3 } from "./s3";
import { connection, queueName, prefix, redis } from "./connection";
import type { ChapterBatchJobPayload, ContestCreationJobPayload } from "./types";
import {
    buildContextPackForContest,
    generateChapterTestFilesBatch,
    generateContestChapters,
    generateContestRules,
    type ChapterBatchInput,
} from "@devblitz-v1/server/src/services/agent.service";
import { serializeChapterDescription } from "@devblitz-v1/server/src/utils/description";

const CREATION_QUEUE_NAME = "devblitz-contest-creation";

// ─── Contest Creation Processor ───────────────────────────────────────────────

async function processContestCreation(job: Job<ContestCreationJobPayload>) {
    const { creationJobId, contestId, prdText, name, description } = job.data;

    console.log(`[CreationWorker] Job received! Job ID: ${job.id}, Contest: ${name}`);

    try {
        // Step 1: Generate rules
        await prisma.contestCreationJob.update({
            where: { id: creationJobId },
            data: {
                status: "GENERATING_RULES",
                currentStep: "Analyzing PRD and generating contest rules...",
                completedSteps: 0,
            },
        });

        console.log(`[CreationWorker] Generating rules for contest: ${name}`);
        const rules = await generateContestRules(prdText, name, description);

        await prisma.contest.update({
            where: { id: contestId },
            data: { rulesJson: rules },
        });

        // Step 2: Generate chapters
        await prisma.contestCreationJob.update({
            where: { id: creationJobId },
            data: {
                status: "GENERATING_CHAPTERS",
                currentStep: "Generating chapter structure and tests...",
                completedSteps: 1,
            },
        });

        console.log(`[CreationWorker] Generating chapters for contest: ${name}`);
        const chapters = await generateContestChapters(rules, prdText, name, description);

        // Step 3: Save chapters to DB
        await prisma.contestCreationJob.update({
            where: { id: creationJobId },
            data: {
                status: "SAVING_CHAPTERS",
                currentStep: `Saving ${chapters.chapters.length} chapters to database...`,
                completedSteps: 2,
            },
        });

        console.log(`[CreationWorker] Saving ${chapters.chapters.length} chapters for contest: ${name}`);
        for (const chapter of chapters.chapters) {
            await prisma.chapter.create({
                data: {
                    contestId,
                    name: chapter.name,
                    description: serializeChapterDescription(chapter.description),
                    expectations: chapter.expectations,
                    uuid: crypto.randomUUID(),
                    order: chapter.order,
                    totalTests: chapter.totalTests,
                    minPassThreshold: chapter.minPassThreshold,
                    tests: {
                        createMany: {
                            data: chapter.tests.map((test) => ({
                                description: test.description,
                                points: test.points,
                                difficulty: test.difficulty,
                            })),
                        },
                    },
                },
            });
        }

        // Mark complete
        await prisma.contestCreationJob.update({
            where: { id: creationJobId },
            data: {
                status: "COMPLETED",
                currentStep: "Contest created successfully!",
                completedSteps: 3,
                finishedAt: new Date(),
            },
        });

        console.log(`[CreationWorker] Contest creation completed: ${name} (${chapters.chapters.length} chapters)`);
    } catch (error) {
        console.error(`[CreationWorker] Error creating contest:`, error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";

        await prisma.contestCreationJob.update({
            where: { id: creationJobId },
            data: {
                status: "FAILED",
                lastError: errorMessage,
                finishedAt: new Date(),
            },
        });

        throw error; // Let BullMQ handle retry
    }
}

// ─── Test File Generation Processor (Optimized) ──────────────────────────────

async function processChapterBatch(job: Job<ChapterBatchJobPayload>) {
    const {
        publishJobId,
        contestId,
        chapterIds,
        chapterUuids,
        testFileVersion,
    } = job.data;

    console.log(`[Worker] Job received! Job ID: ${job.id}, PublishJob ID: ${publishJobId}, Contest ID: ${contestId}, Chapters: ${chapterIds.length}`);

    // load contest
    const contest = await prisma.contest.findUnique({
        where: { id: contestId },
        select: {
            id: true,
            name: true,
            description: true,
            prdText: true,
        },
    });

    console.log(`[Worker] Loaded contest: ${contest ? contest.name : 'NOT FOUND'}`)

    if (!contest || !contest.prdText) {
        throw new Error("Contest not found or PRD not found");
    }

    // Batch status update: single updateMany instead of per-chapter loop
    await prisma.chapter.updateMany({
        where: {
            id: { in: chapterIds },
            testFileVersion: testFileVersion,
            testFileStatus: { in: ["QUEUED", "FAILED", "NONE"] },
        },
        data: {
            testFileStatus: "GENERATING",
            testFileError: null,
        },
    });

    // Query back which chapters were claimed
    const chaptersToGenerate = await prisma.chapter.findMany({
        where: {
            id: { in: chapterIds },
            testFileStatus: "GENERATING",
            testFileVersion: testFileVersion,
        },
        include: { tests: true },
        orderBy: { order: "asc" },
    });

    if (!chaptersToGenerate.length) {
        return;
    }

    console.log(`[Worker] Chapters to generate: ${chaptersToGenerate.length} out of ${chapterIds.length} total`);

    // Build context pack (shared across all chapters in this batch)
    console.log(`[Worker] Building context pack for contest: ${contest.name}`);
    const contextPack = buildContextPackForContest({
        prdText: contest.prdText,
        name: contest.name,
        description: contest.description,
    });

    console.log(`[Worker] Context pack built (length: ${contextPack.length} chars)`);

    // Per-chapter AI generation for granular progress
    for (const ch of chaptersToGenerate) {
        const chapterInput: ChapterBatchInput = {
            chapterUuid: ch.uuid,
            name: ch.name,
            description: ch.description ?? undefined,
            order: ch.order,
            tests: ch.tests.map((t) => ({
                description: t.description,
                points: t.points,
                difficulty: t.difficulty as "EASY" | "MEDIUM" | "HARD",
            })),
        };

        let fileContent: string | undefined;

        try {
            console.log(`[Worker] Generating test file for chapter: ${ch.name} (${ch.uuid})`);
            const generated = await generateChapterTestFilesBatch({
                contextPack,
                chapters: [chapterInput],
            });

            fileContent = generated.find((g) => g.chapterUuid === ch.uuid)?.fileContent;
        } catch (error) {
            console.error(`[Worker] Error generating test file for chapter ${ch.uuid}:`, error);
            const errorMessage = error instanceof Error ? error.message : "Unknown error generating tests";

            await prisma.$transaction(async (tx) => {
                await tx.chapter.update({
                    where: { id: ch.id },
                    data: {
                        testFileStatus: "FAILED",
                        testFileError: errorMessage,
                    },
                });
                await tx.contestPublishJob.update({
                    where: { id: publishJobId },
                    data: {
                        failedChapters: { increment: 1 },
                        lastError: errorMessage,
                    },
                });
            });
            continue;
        }

        if (!fileContent) {
            console.warn(`[Worker] No fileContent generated for chapter ${ch.uuid} (${ch.name})`);
            const msg = "No fileContent generated for chapter";
            await prisma.$transaction(async (tx) => {
                await tx.chapter.update({
                    where: { id: ch.id },
                    data: {
                        testFileStatus: "FAILED",
                        testFileError: msg,
                    },
                });
                await tx.contestPublishJob.update({
                    where: { id: publishJobId },
                    data: {
                        failedChapters: { increment: 1 },
                        lastError: msg,
                    },
                });
            });
            continue;
        }

        // Upload to S3 and update DB
        try {
            const key = await uploadTestFileToS3({
                contestId: contest.id,
                chapterUuid: ch.uuid,
                version: testFileVersion,
                content: fileContent,
            });

            const hash = createHash("sha256").update(fileContent).digest("hex");

            await prisma.$transaction(async (tx) => {
                await tx.chapter.update({
                    where: { id: ch.id },
                    data: {
                        testFileS3Key: key,
                        testFileHash: hash,
                        testFileStatus: "READY",
                        testFileError: null,
                    },
                });
                await tx.contestPublishJob.update({
                    where: { id: publishJobId },
                    data: {
                        completedChapters: { increment: 1 },
                    },
                });
            });
            console.log(`[Worker] Successfully updated chapter ${ch.uuid} status to READY`);
        } catch (error) {
            console.error(`[Worker] Error processing chapter ${ch.uuid}:`, error);
            const msg = error instanceof Error
                ? `Upload-or-DB error: ${error.message}`
                : "Unknown upload-or-DB error";

            await prisma.$transaction(async (tx) => {
                await tx.chapter.update({
                    where: { id: ch.id },
                    data: {
                        testFileStatus: "FAILED",
                        testFileError: msg,
                    },
                });
                await tx.contestPublishJob.update({
                    where: { id: publishJobId },
                    data: {
                        failedChapters: { increment: 1 },
                        lastError: msg,
                    },
                });
            });
        }
    }

    // Job is complete, mark status
    const jobRecord = await prisma.contestPublishJob.findUnique({
        where: { id: publishJobId },
    });

    if (!jobRecord) {
        return;
    }

    if (jobRecord.completedChapters + jobRecord.failedChapters >= jobRecord.totalChapters) {
        const finalStatus = jobRecord.failedChapters > 0 ? "FAILED" : "COMPLETED";
        await prisma.contestPublishJob.update({
            where: { id: publishJobId },
            data: {
                status: finalStatus,
                finishedAt: new Date(),
            },
        });
    }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
    // Create queue instances
    const testGenQueue = new Queue<ChapterBatchJobPayload>(queueName, {
        connection,
        prefix,
    });

    const creationQueue = new Queue<ContestCreationJobPayload>(CREATION_QUEUE_NAME, {
        connection,
        prefix,
    });

    // Queue events for monitoring
    const queueEvents = new QueueEvents(queueName, {
        connection,
        prefix,
    });

    const creationQueueEvents = new QueueEvents(CREATION_QUEUE_NAME, {
        connection,
        prefix,
    });

    // Test file generation worker
    const testGenWorker = new Worker<ChapterBatchJobPayload>(
        queueName,
        async (job) => {
            try {
                console.log(`[Worker] Processing job ${job.id} for publishJob ${job.data.publishJobId}`);
                await processChapterBatch(job);
                console.log(`[Worker] Successfully completed job ${job.id}`);
            } catch (error) {
                console.error(`[Worker] Error processing job ${job.id}:`, error);
                throw error;
            }
        },
        {
            connection,
            prefix,
            concurrency: 5,
            lockDuration: 300000,
            stalledInterval: 30000,
            maxStalledCount: 3,
        }
    );

    // Contest creation worker
    const creationWorker = new Worker<ContestCreationJobPayload>(
        CREATION_QUEUE_NAME,
        async (job) => {
            try {
                console.log(`[CreationWorker] Processing job ${job.id} for contest ${job.data.name}`);
                await processContestCreation(job);
                console.log(`[CreationWorker] Successfully completed job ${job.id}`);
            } catch (error) {
                console.error(`[CreationWorker] Error processing job ${job.id}:`, error);
                throw error;
            }
        },
        {
            connection,
            prefix,
            concurrency: 2,
            lockDuration: 600000, // 10 minutes for AI calls
            stalledInterval: 60000,
            maxStalledCount: 2,
        }
    );

    // Event handlers for test gen worker
    testGenWorker.on('completed', (job) => {
        console.log(`[Worker] Job ${job.id} completed successfully`);
    });
    testGenWorker.on('failed', (job, err) => {
        console.error(`[Worker] Job ${job?.id} failed:`, err);
    });
    testGenWorker.on('error', (err) => {
        console.error(`[Worker] Worker error:`, err);
    });
    testGenWorker.on('stalled', (jobId) => {
        console.warn(`[Worker] Job ${jobId} has stalled and will be retried`);
    });
    testGenWorker.on('ready', () => {
        console.log(`[Worker] Test generation worker is ready`);
    });

    // Event handlers for creation worker
    creationWorker.on('completed', (job) => {
        console.log(`[CreationWorker] Job ${job.id} completed successfully`);
    });
    creationWorker.on('failed', (job, err) => {
        console.error(`[CreationWorker] Job ${job?.id} failed:`, err);
    });
    creationWorker.on('error', (err) => {
        console.error(`[CreationWorker] Worker error:`, err);
    });
    creationWorker.on('stalled', (jobId) => {
        console.warn(`[CreationWorker] Job ${jobId} has stalled and will be retried`);
    });
    creationWorker.on('ready', () => {
        console.log(`[CreationWorker] Contest creation worker is ready`);
    });

    // Monitor queue events
    queueEvents.on('stalled', ({ jobId }) => {
        console.warn(`[Queue] Test gen job ${jobId} stalled`);
    });
    creationQueueEvents.on('stalled', ({ jobId }) => {
        console.warn(`[Queue] Creation job ${jobId} stalled`);
    });

    console.log(`[Worker] Starting workers...`);
    console.log(`[Worker] Test generation queue: "${queueName}" with prefix "${prefix}"`);
    console.log(`[Worker] Contest creation queue: "${CREATION_QUEUE_NAME}" with prefix "${prefix}"`);

    // Check initial queue states
    const testGenCounts = await testGenQueue.getJobCounts();
    const creationCounts = await creationQueue.getJobCounts();
    console.log(`[Worker] Test gen queue state:`, testGenCounts);
    console.log(`[Worker] Creation queue state:`, creationCounts);

    // Periodic status logging
    const statusInterval = setInterval(async () => {
        try {
            const tgCounts = await testGenQueue.getJobCounts();
            const ccCounts = await creationQueue.getJobCounts();
            const tgActive = (tgCounts.waiting ?? 0) + (tgCounts.active ?? 0) + (tgCounts.failed ?? 0) + (tgCounts.delayed ?? 0);
            const ccActive = (ccCounts.waiting ?? 0) + (ccCounts.active ?? 0) + (ccCounts.failed ?? 0) + (ccCounts.delayed ?? 0);
            if (tgActive > 0) {
                console.log(`[Worker] Test gen - Waiting: ${tgCounts.waiting}, Active: ${tgCounts.active}, Failed: ${tgCounts.failed}`);
            }
            if (ccActive > 0) {
                console.log(`[Worker] Creation - Waiting: ${ccCounts.waiting}, Active: ${ccCounts.active}, Failed: ${ccCounts.failed}`);
            }
        } catch (e) {
            // Ignore errors in status check
        }
    }, 30000);

    // Graceful shutdown
    const shutdown = async () => {
        console.log('[Worker] Shutting down gracefully...');
        clearInterval(statusInterval);
        await testGenWorker.close();
        await creationWorker.close();
        await queueEvents.close();
        await creationQueueEvents.close();
        await testGenQueue.close();
        await creationQueue.close();
        await redis.quit();
        process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    // Keep process alive
    await new Promise(() => {});
}

main().catch((err) => {
    console.error('[Worker] Fatal error:', err);
    process.exit(1);
});
