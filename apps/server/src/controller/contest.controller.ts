import { testGenerationQueue } from "@/queue/test-generation.queue";
import { contestCreationQueue } from "@/queue/contest-creation.queue";
// generateContestChapters and generateContestRules moved to worker
import leaderboardService from "@/services/leaderboard.service";
import { presignDownload } from "@/services/s3.service";
import { parsePRDDocument, scrape } from "@/services/scrape.service";
import submissionService from "@/services/submissions.service";
import { serializeChapterDescription } from "@/utils/description";
import { createContestSchema, submitChapterResultsSchema, updateContestSchema } from "@/utils/types";
import { ensureContestStatusCurrent } from "@/utils/contest-status";
import prisma from "@devblitz-v1/db";
import type { Request, Response } from "express";

const createContest = async (req: Request, res: Response) => {
    try {
        const { id: organizer_id } = req.user;
        const prdFile = req.file;

        const { success, error, data } = createContestSchema.safeParse(
            req.body
        );

        if (!success) {
            return res.status(400).json({
                success: false,
                message: error?.message || "Invalid request body",
            });
        }

        const { name, description, prdUrl, startDate, endDate, isTimed } = data;

        if (!prdFile && !prdUrl) {
            return res.status(400).json({
                success: false,
                message: "PRD file or PRD URL is required",
            });
        }

        let prdText: string | undefined;

        if (prdUrl) {
            const prdContent = await scrape(prdUrl);
            prdText = prdContent;
        }

        if (prdFile) {
            const prdContent = await parsePRDDocument(prdFile.buffer);
            prdText = prdContent;
        }

        if (!prdText) {
            return res.status(400).json({
                success: false,
                message: "Failed to parse PRD document",
            });
        }

        const now = new Date();

        // Convert string dates to Date objects or null
        const startDateObj = startDate ? new Date(startDate) : null;
        const endDateObj = endDate ? new Date(endDate) : null;

        if (startDateObj && endDateObj && startDateObj > endDateObj) {
            return res.status(400).json({
                success: false,
                message:
                    "Start date must be before end date and not in the past",
            });
        }

        if (startDateObj && startDateObj < now) {
            return res.status(400).json({
                success: false,
                message: "Start date must be in the future",
            });
        }

        // Create contest + creation job in a single transaction
        const { contest, creationJob } = await prisma.$transaction(async (tx) => {
            const contest = await tx.contest.create({
                data: {
                    name,
                    description,
                    prdUrl,
                    prdText,
                    organizerId: organizer_id,
                    startDate: startDateObj,
                    endDate: endDateObj,
                    isTimed: isTimed === "true" ? true : false,
                    status: "DRAFT",
                },
            });

            const creationJob = await tx.contestCreationJob.create({
                data: {
                    contestId: contest.id,
                    status: "PENDING",
                    currentStep: "Queued for processing",
                    startedAt: new Date(),
                },
            });

            await tx.contest.update({
                where: { id: contest.id },
                data: { latestCreationJobId: creationJob.id },
            });

            return { contest, creationJob };
        });

        // Enqueue AI generation work to background worker
        await contestCreationQueue.add("contest-creation", {
            creationJobId: creationJob.id,
            contestId: contest.id,
            prdText,
            name,
            description: description || "",
        });

        return res.status(202).json({
            success: true,
            message: "Contest created. AI generation started in the background.",
            data: {
                contestId: contest.id,
                creationJobId: creationJob.id,
                status: "PENDING",
            },
        });
    } catch (error) {
        console.error("Error while creating contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const getContest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: user_id, role } = req.user;

        console.log("id: ", id)
        console.log("role", role);

        if (role === "ORGANIZER") {
            const contest = await prisma.contest.findUnique({
                where: {
                    id: id as string,
                    organizerId: user_id,
                },
                include: {
                    chapters: {
                        include: {
                            tests: true,
                        },
                    },
                },
            });

            if (!contest) {
                return res.status(404).json({
                    success: false,
                    message: "Contest not found",
                });
            }

            return res.status(200).json({
                success: true,
                message: "Contest fetched successfully",
                data: contest,
            });
        } else {
            // PARTICIPANT role
            const contest = await prisma.contest.findUnique({
                where: {
                    id: id as string,
                    status: { in: ["UPCOMING", "ACTIVE", "COMPLETED"] },
                },
                select: {
                    id: true,
                    name: true,
                    description: true,
                    status: true,
                    startDate: true,
                    endDate: true,
                    isTimed: true,
                    rulesJson: true,
                    publishedAt: true,
                    createdAt: true,
                    updatedAt: true,
                    _count: {
                        select: {
                            chapters: true,
                            userContests: true,
                        }
                    },
                    userContests: {
                        where: {
                            userId: user_id
                        },
                        select: {
                            id: true,
                            totalPoints: true,
                            currentChapter: true,
                        }
                    }
                }
            });

            if (!contest) {
                return res.status(404).json({
                    success: false,
                    message: "Contest not found",
                });
            }

            // Lazy-evaluate contest status based on current time
            const currentStatus = await ensureContestStatusCurrent(contest);

            // Transform data to include isJoined and userProgress
            const transformedContest = {
                id: contest.id,
                name: contest.name,
                description: contest.description,
                status: currentStatus,
                startDate: contest.startDate,
                endDate: contest.endDate,
                isTimed: contest.isTimed,
                rulesJson: contest.rulesJson,
                publishedAt: contest.publishedAt,
                createdAt: contest.createdAt,
                updatedAt: contest.updatedAt,
                totalChapters: contest._count.chapters,
                totalParticipants: contest._count.userContests,
                isJoined: contest.userContests.length > 0,
                userProgress: contest.userContests.length > 0 ? {
                    totalPoints: contest.userContests[0]?.totalPoints,
                    currentChapter: contest.userContests[0]?.currentChapter ?? 0,
                    rank: 0,
                } : undefined
            };

            return res.status(200).json({
                success: true,
                message: "Contest fetched successfully",
                data: transformedContest,
            });
        }
    } catch (error) {
        console.error("Error while getting contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const updateContest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const { success, error, data } = updateContestSchema.safeParse(
            req.body
        );

        if (!success) {
            return res.status(400).json({
                success: false,
                message: error?.message || "Invalid request body",
            });
        }

        const existingContest = await prisma.contest.findUnique({
            where: {
                id: id as string,
                organizerId: organizer_id,
            },
            include: {
                chapters: {
                    include: {
                        tests: true,
                    },
                },
            },
        });

        if (!existingContest) {
            return res.status(404).json({
                success: false,
                message:
                    "Contest not found or you don't have permission to update it",
            });
        }

        if (data.startDate && data.endDate) {
            if (new Date(data.startDate) > new Date(data.endDate)) {
                return res.status(400).json({
                    success: false,
                    message: "Start date must be before end date",
                });
            }
        }

        const contestUpdateData: any = {};
        if (data.name !== undefined) contestUpdateData.name = data.name;
        if (data.description !== undefined)
            contestUpdateData.description = data.description;
        if (data.prdUrl !== undefined) contestUpdateData.prdUrl = data.prdUrl;
        if (data.startDate !== undefined)
            contestUpdateData.startDate = new Date(data.startDate);
        if (data.endDate !== undefined)
            contestUpdateData.endDate = new Date(data.endDate);
        if (data.isTimed !== undefined)
            contestUpdateData.isTimed = data.isTimed === "true" ? true : false;
        if (data.status !== undefined) contestUpdateData.status = data.status;


        const updatedContest = await prisma.$transaction(async (tx) => {
            const contest = await tx.contest.update({
                where: { id: id as string },
                data: contestUpdateData,
            });

            if (data.chapters && data.chapters.length > 0) {
                const existingChapterIds = existingContest.chapters.map(
                    (ch) => ch.id
                );
                const updatedChapterIds = data.chapters.map((ch) => ch.id);

                const chaptersToDelete = existingChapterIds.filter(
                    (chId) => !updatedChapterIds.includes(chId)
                );

                if (chaptersToDelete.length > 0) {
                    await tx.chapter.deleteMany({
                        where: {
                            id: { in: chaptersToDelete },
                            contestId: contest.id,
                        },
                    });
                }

                for (const chapterData of data.chapters) {
                    const existingChapter = existingContest.chapters.find(
                        (ch) => ch.id === chapterData.id
                    );

                    if (existingChapter) {
                        await tx.chapter.update({
                            where: { id: chapterData.id },
                            data: {
                                name: chapterData.name,
                                ...(chapterData.description !== undefined && {
                                    description: serializeChapterDescription(chapterData.description),
                                }),
                                order: chapterData.order,
                                totalTests: chapterData.totalTests,
                                minPassThreshold: chapterData.minPassThreshold,
                            },
                        });

                        const existingTestIds = existingChapter.tests.map(
                            (t) => t.id
                        );
                        const updatedTestIds = chapterData.tests.map(
                            (t) => t.id
                        );

                        const testsToDelete = existingTestIds.filter(
                            (testId) => !updatedTestIds.includes(testId)
                        );

                        if (testsToDelete.length > 0) {
                            await tx.test.deleteMany({
                                where: {
                                    id: { in: testsToDelete },
                                    chapterId: chapterData.id,
                                },
                            });
                        }

                        for (const testData of chapterData.tests) {
                            const existingTest = existingChapter.tests.find(
                                (t) => t.id === testData.id
                            );

                            if (existingTest) {
                                await tx.test.update({
                                    where: { id: testData.id },
                                    data: {
                                        description: testData.description,
                                        points: testData.points,
                                        difficulty: testData.difficulty,
                                    },
                                });
                            } else {
                                await tx.test.create({
                                    data: {
                                        chapterId: chapterData.id,
                                        description: testData.description,
                                        points: testData.points,
                                        difficulty: testData.difficulty,
                                    },
                                });
                            }
                        }
                    } else {
                        await tx.chapter.create({
                            data: {
                                contestId: contest.id,
                                name: chapterData.name,
                                description: serializeChapterDescription(chapterData.description),
                                uuid: crypto.randomUUID(),
                                order: chapterData.order,
                                totalTests: chapterData.totalTests,
                                minPassThreshold: chapterData.minPassThreshold,
                                tests: {
                                    createMany: {
                                        data: chapterData.tests.map((test) => ({
                                            description: test.description,
                                            points: test.points,
                                            difficulty: test.difficulty,
                                        })),
                                    },
                                },
                            },
                        });
                    }
                }
            }

            return await tx.contest.findUnique({
                where: { id: contest.id },
                include: {
                    chapters: {
                        include: {
                            tests: true,
                        },
                        orderBy: {
                            order: "asc",
                        },
                    },
                },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Contest updated successfully",
            data: updatedContest,
        });
    } catch (error) {
        console.error("Error while updating contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const deleteContest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: { id: id as string, organizerId: organizer_id },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message:
                    "Contest not found or you don't have permission to delete it",
            });
        }

        // Delete all related records in a transaction
        await prisma.$transaction(async (tx) => {
            const contestId = id as string;

            // Delete chapters (which will cascade delete tests due to onDelete: Cascade)
            await tx.chapter.deleteMany({
                where: { contestId },
            });

            // Delete publish jobs
            await tx.contestPublishJob.deleteMany({
                where: { contestId },
            });

            // Delete leaderboard entries
            await tx.leaderboardEntry.deleteMany({
                where: { contestId },
            });

            // UserContest and ContestCreationJob will be deleted automatically
            // due to onDelete: Cascade, but we can be explicit if needed

            // Finally, delete the contest
            await tx.contest.delete({
                where: { id: contestId, organizerId: organizer_id },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Contest deleted successfully",
        });
    } catch (error) {
        console.error("Error while deleting contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const publishContest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: { id: id as string, organizerId: organizer_id },
            include: {
                chapters: {
                    include: {
                        tests: true,
                    },
                    orderBy: {
                        order: "asc",
                    },
                },
            },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message:
                    "Contest not found or you don't have permission to publish it",
            });
        }

        if (!contest.chapters || contest.chapters.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Contest has no chapters",
            });
        }

        const chapterWithoutTests = contest.chapters.filter(
            (ch) => !ch.tests || ch.tests.length === 0
        );

        if (chapterWithoutTests.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Chapters without tests: ${chapterWithoutTests
                    .map((ch) => ch.name)
                    .join(", ")}`,
            });
        }


        const publishJob = await prisma.$transaction(async (tx) => {
            await tx.chapter.updateMany({
                where: {
                    contestId: contest.id as string,
                },
                data: {
                    testFileVersion: { increment: 1 },
                    testFileStatus: "QUEUED",
                    testFileError: null,
                },
            });


            // publish new job
            const job = await tx.contestPublishJob.create({
                data: {
                    contestId: contest.id as string,
                    status: "GENERATING",
                    totalChapters: contest.chapters.length,
                    startedAt: new Date(),
                },
            });

            // update contest
            await tx.contest.update({
                where: {
                    id: contest.id as string,
                },
                data: {
                    publishedAt: new Date(),
                    latestPublishJobId: job.id,
                },
            });

            return job;
        });

        // Fetch updated chapters to get the correct testFileVersion after increment
        const updatedChapters = await prisma.chapter.findMany({
            where: {
                contestId: contest.id as string,
            },
            select: {
                id: true,
                uuid: true,
                testFileVersion: true,
            },
            orderBy: {
                order: "asc",
            },
        });

        if (!updatedChapters.length) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch updated chapters",
            });
        }

        const testFileVersion = updatedChapters[0]?.testFileVersion ?? 1;

        console.log(`[Publish] Contest ${contest.id} has ${updatedChapters.length} chapters to process`);

        const BATCH_SIZE = 5;
        const chapterBatches: {
            ids: string[];
            uuids: string[];
        }[] = [];

        for (let i = 0; i < updatedChapters.length; i += BATCH_SIZE) {
            const slice = updatedChapters.slice(i, i + BATCH_SIZE);
            chapterBatches.push({
                ids: slice.map((ch) => ch.id),
                uuids: slice.map((ch) => ch.uuid),
            });
        }

        console.log(`[Publish] Created ${chapterBatches.length} batches for queue`);

        for (const batch of chapterBatches) {
            console.log(`[Publish] Adding batch with ${batch.ids.length} chapters to queue`);
            await testGenerationQueue.add("chapter-batch", {
                publishJobId: publishJob.id,
                contestId: contest.id,
                chapterIds: batch.ids,
                chapterUuids: batch.uuids,
                testFileVersion,
                contextPackRef: null,
            });
        }

        return res.status(202).json({
            success: true,
            message:
                "Contest published successfully. Test files are being generated.",
            data: {
                contestId: contest.id,
                publishJobId: publishJob.id,
                status: "GENERATING",
                totalChapters: contest.chapters.length,
                completedChapters: 0,
                failedChapters: 0,
            },
        });
    } catch (error) {
        console.error("Error while publishing contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const getPublishStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: {
                id: id as string,
                organizerId: organizer_id,
            },
            include: {
                chapters: {
                    select: {
                        uuid: true,
                        order: true,
                        testFileStatus: true,
                        testFileError: true,
                    },
                    orderBy: {
                        order: "asc",
                    },
                },
                publishJobs: {
                    orderBy: {
                        createdAt: "desc",
                    },
                    take: 1,
                },
            },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found",
            });
        }

        const latestJob = contest.publishJobs[0] || null;

        // aggregate chapter statuses
        const chapterStatuses = contest.chapters.reduce((acc, ch) => {
            acc[ch.testFileStatus] = (acc[ch.testFileStatus] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        if (contest.publishJobs[0]?.status === "COMPLETED") {
            await prisma.contest.update({
                where: {
                    id: contest.id
                },
                data: {
                    status: "UPCOMING"
                }
            })
        }

        return res.status(200).json({
            success: true,
            message: "Publish status fetched successfully",
            data: {
                publishJob: latestJob
                    ? {
                        id: latestJob.id,
                        status: latestJob.status,
                        totalChapters: latestJob.totalChapters,
                        completedChapters: latestJob.completedChapters,
                        failedChapters: latestJob.failedChapters,
                        lastError: latestJob.lastError,
                    }
                    : null,
                chapterStatuses,
                chapters: contest.chapters.map((ch) => ({
                    uuid: ch.uuid,
                    order: ch.order,
                    testFileStatus: ch.testFileStatus,
                    testFileError: ch.testFileError,
                })),
            },
        });
    } catch (error) {
        console.error("Error while getting publish status:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const joinContest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: participant_id } = req.user;

        const contest = await prisma.contest.findFirst({
            where: {
                id: id as string,
                status: { in: ["UPCOMING", "ACTIVE"] },
            },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found",
            });
        }

        // check if user already joined the contest
        const userContest = await prisma.userContest.findFirst({
            where: {
                userId: participant_id,
                contestId: id as string,
            },
        });
        
        if (userContest) {
            return res.status(200).json({
                success: true,
                message: "You have already joined the contest",
                data: userContest,
            });
        }

        const newUserContest = await prisma.userContest.create({
            data: {
                userId: participant_id,
                contestId: id as string,
            },
        });

        return res.status(200).json({
            success: true,
            message: "Contest joined successfully",
            data: newUserContest,
        });
    } catch (error) {
        console.error("Error while joining contest:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const getChapterTestFile = async (req: Request, res: Response) => {
    try {
        const { uuid } = req.params;
        const { id: participant_id } = req.user;

        const chapter = await prisma.chapter.findUnique({
            where: {
                uuid: uuid as string
            },
            include: {
                contest: {
                    include: {
                        userContests: {
                            where: {
                                userId: participant_id
                            }
                        }
                    }
                }
            }
        })

        if (!chapter) {
            return res.status(404).json({
                success: false,
                message: "Chapter not found"
            })
        }

        if (!chapter.contest.userContests.length) {
            return res.status(403).json({
                success: false,
                message: "you must join the contest to access test files"
            })
        }

        if (chapter.testFileStatus !== "READY") {
            return res.status(409).json({
                success: false,
                message: `Test file is not ready yet. Status: ${chapter.testFileStatus}`,
                data: {
                    status: chapter.testFileStatus,
                    error: chapter.testFileError
                }
            });
        }

        if (!chapter.testFileS3Key) {
            return res.status(404).json({
                success: false,
                message: "Test file not found in storage"
            })
        }

        const { url, expiresIn } = await presignDownload({
            key: chapter.testFileS3Key,
            expiresIn: 300,
            responseContentType: "text/typescript",
            responseContentDisposition: `attachment; filename=chapter-${chapter.uuid}-tests.test.ts`
        });

        return res.status(200).json({
            success: true,
            message: "test file download url generated",
            data: {
                downloadUrl: url,
                hash: chapter.testFileHash,
                contentType: "text/typescript",
                expiresIn,
                contestId: chapter.contestId,
                chapterUuid: chapter.uuid,
                chapterName: chapter.name
            }
        });

    } catch (error) {
        console.error("Error while getting chapter test files:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const retryPublish = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: { id: id as string, organizerId: organizer_id },
            include: {
                chapters: {
                    where: {
                        testFileStatus: { in: ["QUEUED", "FAILED"] },
                    },
                    select: {
                        id: true,
                        uuid: true,
                        testFileVersion: true,
                    },
                    orderBy: {
                        order: "asc",
                    },
                },
            },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found",
            });
        }

        if (contest.chapters.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No chapters need retrying - all are READY or GENERATING",
            });
        }

        // Reset chapters to QUEUED
        await prisma.chapter.updateMany({
            where: {
                id: { in: contest.chapters.map(c => c.id) },
            },
            data: {
                testFileStatus: "QUEUED",
                testFileError: null,
            },
        });

        const testFileVersion = contest.chapters[0]?.testFileVersion ?? 1;

        // Create batches and add to queue
        const BATCH_SIZE = 5;
        const chapterBatches: { ids: string[]; uuids: string[] }[] = [];

        for (let i = 0; i < contest.chapters.length; i += BATCH_SIZE) {
            const slice = contest.chapters.slice(i, i + BATCH_SIZE);
            chapterBatches.push({
                ids: slice.map((ch) => ch.id),
                uuids: slice.map((ch) => ch.uuid),
            });
        }

        // Get or create publish job
        let publishJob = await prisma.contestPublishJob.findFirst({
            where: {
                contestId: contest.id,
                status: "GENERATING",
            },
        });

        if (!publishJob) {
            publishJob = await prisma.contestPublishJob.create({
                data: {
                    contestId: contest.id,
                    status: "GENERATING",
                    totalChapters: contest.chapters.length,
                    startedAt: new Date(),
                },
            });
        }

        console.log(`[Retry] Re-queuing ${contest.chapters.length} chapters in ${chapterBatches.length} batches`);

        for (const batch of chapterBatches) {
            await testGenerationQueue.add("chapter-batch", {
                publishJobId: publishJob.id,
                contestId: contest.id,
                chapterIds: batch.ids,
                chapterUuids: batch.uuids,
                testFileVersion,
                contextPackRef: null,
            });
        }

        return res.status(202).json({
            success: true,
            message: `Retrying ${contest.chapters.length} chapters`,
            data: {
                contestId: contest.id,
                publishJobId: publishJob.id,
                chaptersRetried: contest.chapters.length,
                batchesCreated: chapterBatches.length,
            },
        });
    } catch (error) {
        console.error("Error while retrying publish:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const submitChapterResults = async (req: Request, res: Response) => {
    try {
        const { uuid: chapterUuid } = req.params;
        const { id: participant_id } = req.user;

        const { success, error, data } = submitChapterResultsSchema.safeParse(req.body);

        if (!success) {
            return res.status(400).json({
                success: false,
                message: error?.message || "Invalid request body"
            })
        }

        if (!data) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            })
        }

        const payload = data;

        if (payload.passed + payload.failed !== payload.total) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            })
        }

        if (payload.testCases.length !== payload.total) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            })
        }

        const userContest = await prisma.userContest.findFirst({
            where: {
                userId: participant_id,
            }
        })

        if (!userContest) {
            return res.status(404).json({
                success: false,
                message: "User contest not found"
            })
        }

        const result = await submissionService.handleSubmission(
            participant_id,
            chapterUuid as string,
            payload
        )

        return res.status(200).json({
            success: true,
            message: "Chapter results submitted successfully",
            data: result
        })

    } catch (error: any) {
        console.error('Submission error:', error);

        if (error.message === 'Chapter not found') {
            return res.status(404).json({
                success: false,
                error: 'Chapter not found'
            });
        }

        if (error.message === 'Contest not active') {
            return res.status(403).json({
                success: false,
                error: 'Contest is not active'
            });
        }

        return res.status(500).json({
            success: false,
            error: 'Failed to process submission'
        });
    }
}

const submissionHistory = async (req: Request, res: Response) => {
    try {
        const { id: participant_id } = req.user;
        const { uuid: chapterUuid } = req.params;

        const history = await submissionService.getSubmissionHistory(participant_id, chapterUuid as string);

        return res.status(200).json({
            success: true,
            message: "Submission history fetched successfully",
            data: history
        });

    } catch (error) {
        console.log("Error while getting submission history:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getParticipantStatus = async (req: Request, res: Response) => {
    try {
        const { id: participant_id } = req.user;
        const { id: contest_id } = req.params;

        const status = await submissionService.getParticipantStatus(
            participant_id,
            contest_id as string
        );

        return res.status(200).json({
            success: true,
            data: status
        });
    } catch (error) {
        console.log("Error while getting participant status:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getLeaderboard = async (req: Request, res: Response) => {
    try {
        const { id: contest_id } = req.params;
        const limit = parseInt(req.query.limit as string) || 100;
        const page = parseInt(req.query.page as string) || 1;
        const offset =
            typeof req.query.offset !== "undefined"
                ? parseInt(req.query.offset as string) || 0
                : (page - 1) * limit;

        const leaderboard = await leaderboardService.getLeaderboard(contest_id as string, { limit, offset });

        return res.status(200).json({
            success: true,
            message: "Leaderboard fetched successfully",
            data: leaderboard
        });
    } catch (error) {
        console.log("Error while getting leaderboard:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getContestList = async (req: Request, res: Response) => {
    try {
        const { role, id } = req.user;
        const { search, status, sortBy } = req.query;

        // Build where clause
        const buildWhereClause = (baseWhere: any) => {
            const where: any = { ...baseWhere };

            // Search by name (case-insensitive)
            if (search && typeof search === 'string' && search.trim()) {
                where.name = {
                    contains: search.trim(),
                    mode: 'insensitive' as const
                };
            }

            // Filter by status
            if (status && typeof status === 'string') {
                const statusArray = status.split(',').map(s => s.trim().toUpperCase());
                const validStatuses = ['DRAFT', 'UPCOMING', 'ACTIVE', 'COMPLETED'];
                const filteredStatuses = statusArray.filter(s => validStatuses.includes(s));
                if (filteredStatuses.length > 0) {
                    where.status = { in: filteredStatuses };
                }
            }

            return where;
        };

        // Build orderBy clause
        const buildOrderBy = (sortByParam: string | undefined) => {
            if (!sortByParam || typeof sortByParam !== 'string') {
                return { createdAt: 'desc' as const }; // Default: latest
            }

            const sort = sortByParam.toLowerCase();
            switch (sort) {
                case 'name':
                case 'a-z':
                    return { name: 'asc' as const };
                case 'popularity':
                    // For popularity, we'll need to sort after fetching
                    return { createdAt: 'desc' as const };
                case 'latest':
                case 'date':
                default:
                    return { createdAt: 'desc' as const };
            }
        };

        if (role === "ORGANIZER") {
            const where = buildWhereClause({ organizerId: id });
            const orderBy = buildOrderBy(sortBy as string);

            const contests = await prisma.contest.findMany({
                where,
                select: {
                    id: true,
                    name: true,
                    status: true,
                    startDate: true,
                    endDate: true,
                    createdAt: true,
                    _count: {
                        select: {
                            chapters: true,
                            userContests: true,
                        }
                    }
                },
                orderBy
            });

            // Sort by popularity if needed (after fetching)
            let sortedContests = contests;
            if (sortBy === 'popularity') {
                sortedContests = [...contests].sort((a, b) => 
                    (b._count.userContests || 0) - (a._count.userContests || 0)
                );
            }

            // Remove createdAt from response (not needed for polling)
            const responseContests = sortedContests.map(({ createdAt, _count, ...rest }) => ({
                ...rest,
                totalChapters: _count.chapters,
            }));

            return res.status(200).json({
                success: true,
                message: "Contest list fetched successfully",
                data: { contests: responseContests }
            })
        } else {
            const baseWhere = { status: { in: ["UPCOMING", "ACTIVE"] } };
            const where = buildWhereClause(baseWhere);
            const orderBy = buildOrderBy(sortBy as string);

            const contests = await prisma.contest.findMany({
                where,
                select: {
                    id: true,
                    name: true,
                    status: true,
                    createdAt: true,
                    _count: {
                        select: {
                            chapters: true,
                            userContests: true,
                        }
                    },
                    userContests: {
                        where: {
                            userId: id
                        },
                        select: {
                            totalPoints: true,
                            currentChapter: true,
                        }
                    }
                },
                orderBy
            });

            // Lazy-evaluate contest statuses based on current time
            for (const contest of contests) {
                await ensureContestStatusCurrent(contest as any);
            }

            // Transform data to include isJoined and userProgress
            let transformedContests = contests.map(contest => ({
                id: contest.id,
                name: contest.name,
                status: contest.status,
                totalChapters: contest._count.chapters,
                totalParticipants: contest._count.userContests,
                isJoined: contest.userContests.length > 0,
                userProgress: contest.userContests.length > 0 ? {
                    totalPoints: contest.userContests[0]?.totalPoints,
                    currentChapter: contest.userContests[0]?.currentChapter ?? 0,
                } : undefined
            }));

            // Sort by popularity if needed (after transforming)
            if (sortBy === 'popularity') {
                transformedContests = [...transformedContests].sort((a, b) => 
                    (b.totalParticipants || 0) - (a.totalParticipants || 0)
                );
            }

            return res.status(200).json({
                success: true,
                message: "Contest list fetched successfully",
                data: { contests: transformedContests }
            })
        }

    } catch (error) {
        console.error("Error while getting contest list:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const unlockTest = async (req: Request, res: Response) => {
    try {
        const { uuid, testId } = req.params;
        const userId = req.user.id;

        // 1. Find chapter by uuid
        const chapter = await prisma.chapter.findUnique({
            where: { uuid: uuid as string },
            include: {
                tests: true,
                contest: {
                    select: {
                        id: true,
                        status: true,
                    }
                }
            }
        });

        if (!chapter) {
            return res.status(404).json({
                success: false,
                message: "Chapter not found"
            });
        }

        if (chapter.contest.status !== "ACTIVE" && chapter.contest.status !== "COMPLETED") {
            return res.status(400).json({
                success: false,
                message: "Contest is not active"
            });
        }

        // 2. Find userContest to verify participation
        const userContest = await prisma.userContest.findUnique({
            where: {
                userId_contestId: {
                    userId,
                    contestId: chapter.contest.id
                }
            }
        });

        if (!userContest) {
            return res.status(403).json({
                success: false,
                message: "You have not joined this contest"
            });
        }

        // 3. Find the test
        const test = chapter.tests.find(t => t.id === testId);
        if (!test) {
            return res.status(404).json({
                success: false,
                message: "Test not found"
            });
        }

        // 4. Find existing TestResult for this test
        const testResult = await prisma.testResult.findUnique({
            where: {
                userContestId_testId: {
                    userContestId: userContest.id,
                    testId: test.id
                }
            }
        });

        if (!testResult) {
            return res.status(404).json({
                success: false,
                message: "Test result not found. Submit results first."
            });
        }

        // 5. Validate: test failed and locked
        if (testResult.passed) {
            return res.status(400).json({
                success: false,
                message: "Cannot unlock a passed test"
            });
        }

        if (!test.isLockedOnFail) {
            return res.status(400).json({
                success: false,
                message: "This test is not locked"
            });
        }

        if (testResult.viewed) {
            return res.status(400).json({
                success: false,
                message: "Test already unlocked"
            });
        }

        // 6. Check balance
        if (userContest.totalPoints < test.unlockCost) {
            return res.status(400).json({
                success: false,
                message: `Insufficient points. You need ${test.unlockCost} points but have ${userContest.totalPoints} points.`
            });
        }

        // 7. Deduct points and update TestResult
        const [updatedUserContest, updatedTestResult] = await prisma.$transaction([
            prisma.userContest.update({
                where: { id: userContest.id },
                data: {
                    totalPoints: {
                        decrement: test.unlockCost
                    }
                }
            }),
            prisma.testResult.update({
                where: {
                    userContestId_testId: {
                        userContestId: userContest.id,
                        testId: test.id
                    }
                },
                data: {
                    viewed: true
                }
            })
        ]);

        // 8. Update leaderboard
        await leaderboardService.updateUserScore(
            userId,
            chapter.contest.id,
            updatedUserContest.totalPoints
        );

        // 9. Return updated TestResult
        return res.status(200).json({
            success: true,
            message: "Test unlocked successfully",
            data: {
                testResult: updatedTestResult,
                newBalance: updatedUserContest.totalPoints
            }
        });

    } catch (error) {
        console.error("Error unlocking test:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getChapter = async (req: Request, res: Response) => {
    try {
        const { uuid } = req.params;
        const userId = req.user?.id;

        const chapter = await prisma.chapter.findUnique({
            where: { uuid: uuid as string },
            include: {
                tests: {
                    orderBy: { createdAt: 'asc' }
                },
                contest: {
                    select: {
                        id: true,
                        status: true,
                        rulesJson: true,
                    }
                }
            }
        });

        if (!chapter) {
            return res.status(404).json({
                success: false,
                message: "Chapter not found"
            });
        }

        // Get user's test results if logged in
        let userTestResults: any[] = [];
        let userProgress = null;

        if (userId) {
            const userContest = await prisma.userContest.findFirst({
                where: {
                    userId,
                    contestId: chapter.contest.id
                }
            });

            if (userContest) {
                userTestResults = await prisma.testResult.findMany({
                    where: {
                        userContestId: userContest.id,
                        testId: { in: chapter.tests.map(t => t.id) }
                    }
                });

                // Calculate user progress for this chapter
                const passedTests = userTestResults.filter(r => r.passed).length;
                const earnedPoints = userTestResults
                    .filter(r => r.passed)
                    .reduce((sum, r) => {
                        const test = chapter.tests.find(t => t.id === r.testId);
                        return sum + (test?.points || 0);
                    }, 0);
                const maxPoints = chapter.tests.reduce((sum, t) => sum + t.points, 0);

                userProgress = {
                    passedTests,
                    earnedPoints,
                    maxPoints,
                    totalScore: userContest.totalPoints
                };
            }
        }

        // Merge tests with user results
        // For failed-locked tests, hide the description from the response
        const testsWithResults = chapter.tests.map((test, index) => {
            const userResult = userTestResults.find(r => r.testId === test.id);

            let status: "not-attempted" | "passed" | "failed-locked" | "failed-unlocked" = "not-attempted";
            let failureDetails = null;

            if (userResult) {
                if (userResult.passed) {
                    status = "passed";
                } else if (userResult.viewed) {
                    status = "failed-unlocked";
                    // Parse failure details
                    try {
                        failureDetails = userResult.failureDetails ? JSON.parse(userResult.failureDetails) : null;
                    } catch {
                        failureDetails = userResult.failureDetails;
                    }
                } else {
                    status = "failed-locked";
                }
            }

            // For failed-locked and not-attempted tests, don't send the description (locked by default)
            const shouldHideDescription = status === "failed-locked" || status === "not-attempted";

            return {
                id: test.id,
                chapterId: test.chapterId,
                testNumber: index + 1,
                // Hide description for locked tests - send placeholder instead
                description: shouldHideDescription ? "[Run tests to see description]" : test.description,
                points: test.points,
                difficulty: test.difficulty,
                isLockedOnFail: test.isLockedOnFail,
                unlockCost: test.unlockCost,
                // User-specific result data
                status,
                earnedPoints: userResult?.pointsEarned || 0,
                attempts: userResult?.attempts || 0,
                failureDetails,
                viewed: userResult?.viewed || false
            };
        });

        return res.status(200).json({
            success: true,
            message: "Chapter fetched successfully",
            data: {
                ...chapter,
                tests: testsWithResults,
                userProgress
            }
        });

    } catch (error) {
        console.error("Error while getting chapter:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

const getLiveContestStats = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: { id: id as string, organizerId: organizer_id },
            include: {
                chapters: {
                    include: {
                        tests: {
                            include: {
                                testResults: true
                            }
                        }
                    },
                    orderBy: { order: "asc" }
                },
                userContests: {
                    include: {
                        user: { select: { id: true, name: true, email: true } },
                        testResults: {
                            orderBy: { timestamp: "desc" },
                            take: 20
                        }
                    },
                    orderBy: { updatedAt: "desc" }
                }
            }
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found"
            });
        }

        const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
        const activeParticipants = contest.userContests.filter(
            uc => uc.updatedAt >= fiveMinAgo
        ).length;

        const totalSubmissions = contest.userContests.reduce(
            (sum, uc) => sum + uc.testResults.length, 0
        );

        const avgScore = contest.userContests.length > 0
            ? Math.round(
                contest.userContests.reduce((s, uc) => s + uc.totalPoints, 0) /
                contest.userContests.length
              )
            : 0;

        const chapterStats = contest.chapters.map(chapter => {
            const totalParticipants = contest.userContests.length;
            const completedBy = contest.userContests.filter(uc => {
                const chapterTestIds = chapter.tests.map(t => t.id);
                if (chapterTestIds.length === 0) return false;
                return chapterTestIds.every(testId =>
                    uc.testResults.some(r => r.testId === testId && r.passed)
                );
            }).length;

            return {
                name: chapter.name,
                order: chapter.order,
                totalTests: chapter.tests.length,
                completedBy,
                completionRate: totalParticipants > 0
                    ? Math.round((completedBy / totalParticipants) * 100)
                    : 0
            };
        });

        const recentActivity = contest.userContests
            .flatMap(uc =>
                uc.testResults.map(tr => ({
                    userId: uc.user.id,
                    userName: uc.user.name,
                    timestamp: tr.timestamp,
                    passed: tr.passed,
                    testId: tr.testId
                }))
            )
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .slice(0, 20);

        const leaderboard = await leaderboardService.getLeaderboard(id as string, { limit: 10 });

        return res.status(200).json({
            success: true,
            data: {
                contest: {
                    id: contest.id,
                    name: contest.name,
                    status: contest.status,
                    startDate: contest.startDate,
                    endDate: contest.endDate,
                },
                liveStats: {
                    totalParticipants: contest.userContests.length,
                    activeParticipants,
                    totalSubmissions,
                    averageScore: avgScore
                },
                chapterStats,
                recentActivity,
                leaderboard: leaderboard.leaderboard
            }
        });
    } catch (error) {
        console.error("Error while getting live contest stats:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getOrganizerDashboardStats = async (req: Request, res: Response) => {
    try {
        const { id: organizerId } = req.user;

        const contests = await prisma.contest.findMany({
            where: { organizerId },
            include: {
                _count: { select: { chapters: true, userContests: true } },
                chapters: {
                    include: { _count: { select: { tests: true } } }
                }
            }
        });

        const totalContests = contests.length;
        const totalParticipants = contests.reduce((s, c) => s + c._count.userContests, 0);
        const totalChapters = contests.reduce((s, c) => s + c._count.chapters, 0);
        const totalTests = contests.reduce(
            (s, c) => s + c.chapters.reduce((cs, ch) => cs + ch._count.tests, 0),
            0
        );

        const activeContests = contests.filter(c => c.status === "ACTIVE").length;

        return res.status(200).json({
            success: true,
            data: {
                totalContests,
                totalParticipants,
                totalChapters,
                totalTests,
                activeContests
            }
        });
    } catch (error) {
        console.error("Error while getting organizer dashboard stats:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const syncLeaderboard = async (req: Request, res: Response) => {
    try {
        const { id: contestId } = req.params;
        const { id: organizerId } = req.user;

        // Verify contest belongs to organizer
        const contest = await prisma.contest.findUnique({
            where: { id: contestId as string, organizerId }
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found or you don't have permission"
            });
        }

        const result = await leaderboardService.syncLeaderboard(contestId as string);

        return res.status(200).json({
            success: true,
            message: "Leaderboard synced successfully",
            data: result
        });
    } catch (error) {
        console.error("Error syncing leaderboard:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getCreationStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { id: organizer_id } = req.user;

        const contest = await prisma.contest.findUnique({
            where: { id: id as string, organizerId: organizer_id },
            select: {
                id: true,
                latestCreationJobId: true,
                chapters: {
                    select: { id: true, name: true, order: true },
                    orderBy: { order: "asc" },
                },
            },
        });

        if (!contest) {
            return res.status(404).json({
                success: false,
                message: "Contest not found or you don't have permission",
            });
        }

        let creationJob = null;
        if (contest.latestCreationJobId) {
            creationJob = await prisma.contestCreationJob.findUnique({
                where: { id: contest.latestCreationJobId },
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                creationJob: creationJob
                    ? {
                          id: creationJob.id,
                          status: creationJob.status,
                          currentStep: creationJob.currentStep,
                          totalSteps: creationJob.totalSteps,
                          completedSteps: creationJob.completedSteps,
                          lastError: creationJob.lastError,
                      }
                    : null,
                chaptersGenerated: contest.chapters.length,
                chapters: contest.chapters,
            },
        });
    } catch (error) {
        console.error("Error getting creation status:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const contestController = {
    createContest,
    getContest,
    updateContest,
    publishContest,
    deleteContest,
    joinContest,
    getPublishStatus,
    getCreationStatus,
    submitChapterResults,
    getChapterTestFile,
    retryPublish,
    submissionHistory,
    getParticipantStatus,
    getLeaderboard,
    getContestList,
    unlockTest,
    getChapter,
    getLiveContestStats,
    getOrganizerDashboardStats,
    syncLeaderboard,
};
