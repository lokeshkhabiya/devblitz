import type { Request, Response } from "express";
import submissionService from "@/services/submissions.service";
import leaderboardService from "@/services/leaderboard.service";
import prisma from "@devblitz-v1/db";

const getParticipantStats = async (req: Request, res: Response) => {
    try {
        const { id: userId } = req.user;
        const { contestId } = req.query;

        // If contestId provided, return per-contest stats
        if (contestId && typeof contestId === "string") {
            const participantStatus = await submissionService.getParticipantStatus(userId, contestId);
            return res.status(200).json({
                success: true,
                message: "Participant stats retrieved successfully",
                data: participantStatus
            });
        }

        // No contestId: return global dashboard stats across all contests
        const globalStats = await submissionService.getGlobalDashboardStats(userId);
        return res.status(200).json({
            success: true,
            message: "Global participant stats retrieved successfully",
            data: globalStats
        });
    } catch (error) {
        console.error("Error while getting participant stats:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getRecentSubmissions = async (req: Request, res: Response) => {
    try {
        const { id: userId } = req.user;
        const { contestId, limit } = req.query;
        const submissionLimit = limit ? parseInt(limit as string, 10) : 5;

        // If contestId provided, return per-contest submissions
        if (contestId && typeof contestId === "string") {
            const userContest = await prisma.userContest.findUnique({
                where: {
                    userId_contestId: {
                        userId,
                        contestId
                    }
                }
            });

            if (!userContest) {
                return res.status(404).json({
                    success: false,
                    message: "User is not enrolled in this contest"
                });
            }

            const recentSubmissions = await submissionService.getRecentSubmissions(
                userContest.id,
                submissionLimit
            );

            return res.status(200).json({
                success: true,
                message: "Recent submissions retrieved successfully",
                data: {
                    submissions: recentSubmissions,
                    total: recentSubmissions.length
                }
            });
        }

        // No contestId: return global recent submissions across all contests
        const globalSubmissions = await submissionService.getGlobalRecentSubmissions(
            userId,
            submissionLimit
        );

        return res.status(200).json({
            success: true,
            message: "Global recent submissions retrieved successfully",
            data: {
                submissions: globalSubmissions,
                total: globalSubmissions.length
            }
        });
    } catch (error) {
        console.error("Error while getting recent submissions:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getLeaderboardPreview = async (req: Request, res: Response) => {
    try {
        const { id: userId } = req.user;
        let { contestId, limit, offset } = req.query;

        // If no contestId, find user's first active/joined contest
        if (!contestId || typeof contestId !== "string") {
            const firstContest = await prisma.userContest.findFirst({
                where: { userId },
                include: {
                    contest: {
                        select: { id: true, status: true }
                    }
                },
                orderBy: { createdAt: "desc" }
            });

            if (!firstContest) {
                return res.status(200).json({
                    success: true,
                    message: "No contests joined yet",
                    data: {
                        entries: [],
                        totalCount: 0,
                        currentUser: { userId, rank: 0, score: 0 }
                    }
                });
            }

            contestId = firstContest.contestId;
        }

        const leaderboardLimit = limit ? parseInt(limit as string, 10) : 10;
        const leaderboardOffset = offset ? parseInt(offset as string, 10) : 0;

        const leaderboard = await leaderboardService.getLeaderboard(contestId as string, {
            limit: leaderboardLimit,
            offset: leaderboardOffset
        });

        const userRank = await leaderboardService.getUserRank(userId, contestId as string);
        const userScore = await leaderboardService.getUserScore(userId, contestId as string);

        return res.status(200).json({
            success: true,
            message: "Leaderboard retrieved successfully",
            data: {
                ...leaderboard,
                currentUser: {
                    userId,
                    rank: userRank,
                    score: userScore || 0
                }
            }
        });
    } catch (error) {
        console.error("Error while getting leaderboard preview:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getParticipantSubmissions = async (req: Request, res: Response) => {
    try {
        const { id: userId } = req.user;
        const { chapterUuid } = req.query;

        if (!chapterUuid || typeof chapterUuid !== "string") {
            return res.status(400).json({
                success: false,
                message: "Chapter UUID is required"
            });
        }

        const submissionHistory = await submissionService.getSubmissionHistory(
            userId,
            chapterUuid
        );

        return res.status(200).json({
            success: true,
            message: "Participant submissions retrieved successfully",
            data: submissionHistory
        });
    } catch (error) {
        console.error("Error while getting participant submissions:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const participantController = {
    getParticipantStats,
    getRecentSubmissions,
    getLeaderboardPreview,
    getParticipantSubmissions
};
