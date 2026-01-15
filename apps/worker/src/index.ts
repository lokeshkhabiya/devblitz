import "dotenv/config";
import { Worker, Job, QueueEvents, Queue } from "bullmq";
import { createHash } from "crypto";
import prisma from "@devblitz-v1/db";
import { uploadTestFileToS3 } from "./s3";
import { connection, queueName, prefix, redis } from "./connection";
import type { ChapterBatchJobPayload } from "./types";
import {
    buildContextPackForContest,
    generateChapterTestFilesBatch,
    type ChapterBatchInput,
} from "@devblitz-v1/server/src/services/agent.service";

async function processChapterBatch(job: Job<ChapterBatchJobPayload>) {
    const {
        publishJobId,
        contestId,
        chapterIds,
        chapterUuids,
        testFileVersion,
    } = job.data;

    console.log(`[Worker] Job received! Job ID: ${job.id}, PublishJob ID: ${publishJobId}, Contest ID: ${contestId}, Chapters: ${chapterIds.length}`);
    
    // load contest + chapters + test
    const contest = await prisma.contest.findUnique({
        where: {
            id: contestId,
        },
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

    const chapters = await prisma.chapter.findMany({
        where: {
            id: { in: chapterIds },
        },
        include: {
            tests: true,
        },
        orderBy: {
            order: "asc",
        },
    });

    if (!chapters.length) {
        // job can be considered completed
        console.log("chapters length is zero")
        return;
    }

    // set chapters status to generating
    const chaptersToGenerate: typeof chapters = [];

    for (const ch of chapters) {
        const res = await prisma.chapter.updateMany({
            where: {
                id: ch.id,
                testFileVersion: testFileVersion,
                testFileStatus: { in: ["QUEUED", "FAILED", "NONE"] },
            },
            data: {
                testFileStatus: "GENERATING",
                testFileError: null,
            },
        });

        if (res.count === 1) {
            chaptersToGenerate.push(ch);
        }
    }

    if (!chaptersToGenerate.length) {
        // no chapters to generate, job can be considered completed
        return;
    }

    console.log(`[Worker] Chapters to generate: ${chaptersToGenerate.length} out of ${chapters.length} total`); 

    // build context pack
    console.log(`[Worker] Building context pack for contest: ${contest.name}`);
    const contextPack = await buildContextPackForContest({
        prdText: contest.prdText,
        name: contest.name,
        description: contest.description,
    });

    console.log(`[Worker] Context pack built (length: ${contextPack.length} chars)`)

    const batchInput: ChapterBatchInput[] = chaptersToGenerate.map((ch) => ({
        chapterUuid: ch.uuid,
        name: ch.name,
        description: ch.description ?? undefined,
        order: ch.order,
        tests: ch.tests.map((t) => ({
            description: t.description,
            points: t.points,
            difficulty: t.difficulty as "EASY" | "MEDIUM" | "HARD",
        })),
    }));

    console.log(`[Worker] Batch input prepared for ${batchInput.length} chapters`);

    // call qa agent
    let generated;
    try {
        console.log(`[Worker] Calling QA agent to generate test files for ${batchInput.length} chapters...`)
        generated = await generateChapterTestFilesBatch({
            contextPack,
            chapters: batchInput,
        });
        console.log(`[Worker] QA agent returned ${generated.length} generated files`)
    } catch (error) {
        console.error(`[Worker] Error generating test files:`, error);
        const errorMessage =
            error instanceof Error
                ? error.message
                : "Unknown error generating tests";

        console.log(`[Worker] Marking ${chaptersToGenerate.length} chapters as FAILED`);
        await prisma.$transaction(async (tx) => {
            for (const ch of chaptersToGenerate) {
                await tx.chapter.update({
                    where: { id: ch.id },
                    data: {
                        testFileStatus: "FAILED",
                        testFileError: errorMessage,
                    },
                });
            }

            await tx.contestPublishJob.update({
                where: { id: publishJobId },
                data: {
                    failedChapters: { increment: chaptersToGenerate.length },
                    lastError: errorMessage,
                },
            });
        });

        throw error;
    }

    const generatedByUuid = new Map(
        generated.map((g) => [g.chapterUuid, g.fileContent])
    );

    // for each chapter: upload to s3, update chapter + job progress
    console.log(`[Worker] Processing ${chaptersToGenerate.length} chapters for upload and DB update`);
    for (const ch of chaptersToGenerate) {
        const fileContent = generatedByUuid.get(ch.uuid);

        if (!fileContent) {
            console.warn(`[Worker] No fileContent generated for chapter ${ch.uuid} (${ch.name})`);
            // no file for this chapter - mark as failed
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
                    where: {
                        id: ch.id,
                    },
                    data: {
                        testFileS3Key: key,
                        testFileHash: hash,
                        testFileStatus: "READY",
                        testFileError: null,
                    },
                });

                await tx.contestPublishJob.update({
                    where: {
                        id: publishJobId,
                    },
                    data: {
                        completedChapters: { increment: 1 },
                    },
                });
            });
            console.log(`[Worker] Successfully updated chapter ${ch.uuid} status to READY`);
        } catch (error) {
            console.error(`[Worker] Error processing chapter ${ch.uuid}:`, error);
            const msg =
                error instanceof Error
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

	// job is complete, mark status 
	const jobRecord = await prisma.contestPublishJob.findUnique({
		where: {
			id: publishJobId,
		}
	})

	if (!jobRecord) {
		return; 
	}

	if (jobRecord.completedChapters + jobRecord.failedChapters >= jobRecord.totalChapters) {
		const finalStatus = jobRecord.failedChapters > 0 ? "FAILED": "COMPLETED";
		await prisma.contestPublishJob.update({
			where: { id: publishJobId },
			data: {
			  status: finalStatus,
			  finishedAt: new Date(),
			},
		});
	}
}

async function main() {
	// Create a queue instance to check for stalled jobs
	const queue = new Queue<ChapterBatchJobPayload>(queueName, {
		connection,
		prefix,
	});

	// Create queue events to monitor stalled jobs
	const queueEvents = new QueueEvents(queueName, {
		connection,
		prefix,
	});

	const worker = new Worker<ChapterBatchJobPayload>(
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
			// Stalled job configuration
			lockDuration: 300000, // 5 minutes - how long a job can be processed before considered stalled
			stalledInterval: 30000, // Check for stalled jobs every 30 seconds
			maxStalledCount: 3, // Retry stalled jobs up to 3 times
		}
	);

	worker.on('completed', (job) => {
		console.log(`[Worker] Job ${job.id} completed successfully`);
	});

	worker.on('failed', (job, err) => {
		console.error(`[Worker] Job ${job?.id} failed:`, err);
	});

	worker.on('error', (err) => {
		console.error(`[Worker] Worker error:`, err);
	});

	worker.on('stalled', (jobId) => {
		console.warn(`[Worker] Job ${jobId} has stalled and will be retried`);
	});

	worker.on('ready', () => {
		console.log(`[Worker] Worker is ready and listening for jobs`);
	});

	// Monitor queue events for stalled jobs
	queueEvents.on('stalled', ({ jobId }) => {
		console.warn(`[Queue] Job ${jobId} stalled - will be moved back to waiting queue`);
	});

	console.log(`[Worker] Starting worker on queue "${queueName}" with prefix "${prefix}"...`);

	// Check initial queue state
	const initialCounts = await queue.getJobCounts();
	console.log(`[Worker] Initial queue state:`, initialCounts);

	// Keep the process alive and log status periodically
	const statusInterval = setInterval(async () => {
		try {
			const counts = await queue.getJobCounts();
			const waiting = counts.waiting ?? 0;
			const active = counts.active ?? 0;
			const failed = counts.failed ?? 0;
			const delayed = counts.delayed ?? 0;
			if (waiting > 0 || active > 0 || failed > 0 || delayed > 0) {
				console.log(`[Worker] Queue status - Waiting: ${waiting}, Active: ${active}, Failed: ${failed}, Delayed: ${delayed}`);
			}
		} catch (e) {
			// Ignore errors in status check
		}
	}, 30000);

	// Handle graceful shutdown
	const shutdown = async () => {
		console.log('[Worker] Shutting down gracefully...');
		clearInterval(statusInterval);
		await worker.close();
		await queueEvents.close();
		await queue.close();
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
