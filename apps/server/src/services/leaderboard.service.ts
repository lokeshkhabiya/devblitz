import { redis } from "@/queue/test-generation.queue";
import prisma from "@devblitz-v1/db";

export interface LeaderboardEntry {
	userId: string;
	totalPoints: number;
	rank: number;
}

export interface LeaderboardOptions {
	limit?: number;
	offset?: number;
}

export class LeaderboardService {
	private getLeaderboardKey(contestId: string): string {
		return `leaderboard:contest:${contestId}`;
	}

	async updateUserScore(
		userId: string,
		contestId: string,
		totalPoints: number
	): Promise<void> {
		const leaderboardKey = this.getLeaderboardKey(contestId);

		await redis.zadd(leaderboardKey, totalPoints, userId);

		await redis.expire(leaderboardKey, 30 * 24 * 60 * 60);
	}

	async getUserRank(userId: string, contestId: string): Promise<number> {
		const leaderboardKey = this.getLeaderboardKey(contestId);

		const rank = await redis.zrevrank(leaderboardKey, userId);

		if (rank === null) {
			const totalParticipants = await this.getTotalParticipants(contestId);
			return totalParticipants + 1;
		}

		return rank + 1;
	}

	async getTotalParticipants(contestId: string): Promise<number> {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		return await redis.zcard(leaderboardKey);
	}

	async getUserScore(userId: string, contestId: string): Promise<number | null> {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		const score = await redis.zscore(leaderboardKey, userId);
		return score !== null ? parseFloat(score) : null;
	}

	async getLeaderboard(
		contestId: string,
		options?: LeaderboardOptions
	) {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		const { limit = 100, offset = 0 } = options || {};


		const results = await redis.zrevrange(
			leaderboardKey,
			offset,
			offset + limit - 1,
			"WITHSCORES"
		);

		// Parse Redis response (returns [userId, score, userId, score, ...])
		const leaderboard = [];
		for (let i = 0; i < results?.length; i += 2) {
			const userId = results[i];
			const score = Number(results[i + 1]);

			leaderboard.push({
				userId,
				score,
				rank: offset + (i / 2) + 1
			});
		}

		// Fetch user details and contest chapters in parallel
		const userIds = leaderboard.map(entry => entry.userId);
		const [users, contestWithChapters, userContests] = await Promise.all([
			prisma.user.findMany({
				where: { id: { in: userIds as string[] } },
				select: { id: true, email: true, name: true }
			}),
			prisma.contest.findUnique({
				where: { id: contestId },
				select: {
					chapters: {
						select: {
							id: true,
							tests: { select: { id: true } }
						}
					}
				}
			}),
			prisma.userContest.findMany({
				where: { contestId, userId: { in: userIds as string[] } },
				select: {
					userId: true,
					testResults: {
						where: { passed: true },
						select: { testId: true, test: { select: { chapterId: true } } }
					}
				}
			})
		]);

		// Build chapterId -> required test count
		const chapterTestCounts = new Map<string, number>();
		if (contestWithChapters?.chapters) {
			for (const ch of contestWithChapters.chapters) {
				chapterTestCounts.set(ch.id, ch.tests.length);
			}
		}

		// Per user: count chapters where all tests in that chapter are passed
		const chaptersCompletedByUser = new Map<string, number>();
		for (const uc of userContests) {
			const passedByChapter = new Map<string, number>();
			for (const tr of uc.testResults) {
				const cid = tr.test?.chapterId;
				if (!cid) continue;
				passedByChapter.set(cid, (passedByChapter.get(cid) ?? 0) + 1);
			}
			let completed = 0;
			for (const [chapterId, required] of chapterTestCounts) {
				if ((passedByChapter.get(chapterId) ?? 0) === required) completed++;
			}
			chaptersCompletedByUser.set(uc.userId, completed);
		}

		// Merge user details and chaptersCompleted with leaderboard
		const enrichedLeaderboard = leaderboard.map(entry => {
			const user = users.find(u => u.id === entry.userId);
			const chaptersCompleted = chaptersCompletedByUser.get(entry.userId) ?? 0;
			return {
				rank: entry.rank,
				score: entry.score,
				chaptersCompleted,
				user: user ? {
					id: user.id,
					name: user.name,
					email: user.email
				} : null
			};
		});

		const totalParticipants = await this.getTotalParticipants(contestId);

		return {
			leaderboard: enrichedLeaderboard,
			totalParticipants,
			page: Math.floor(offset / limit) + 1,
			pageSize: limit,
			hasMore: offset + limit < totalParticipants
		};
	}


	async getLeaderboardAroundUser(
		userId: string,
		contestId: string,
		contextSize: number = 5
	): Promise<LeaderboardEntry[]> {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		const rank = await redis.zrevrank(leaderboardKey, userId);

		if (rank === null) {
			// User not in leaderboard, return top entries as array
			const results = await redis.zrevrange(
				leaderboardKey,
				0,
				contextSize * 2,
				"WITHSCORES"
			);

			const entries: LeaderboardEntry[] = [];
			for (let i = 0; i < results.length; i += 2) {
				const entryUserId = results[i];
				const totalPoints = Number(results[i + 1]);
				const entryRank = Math.floor(i / 2) + 1;

				entries.push({
					userId: entryUserId as string,
					totalPoints,
					rank: entryRank,
				});
			}

			return entries;
		}

		const start = Math.max(0, rank - contextSize);
		const end = rank + contextSize;

		const results = await redis.zrevrange(
			leaderboardKey,
			start,
			end,
			"WITHSCORES"
		);

		const entries: LeaderboardEntry[] = [];
		for (let i = 0; i < results.length; i += 2) {
			const entryUserId = results[i];
			const totalPoints = Number(results[i + 1]);
			const entryRank = start + Math.floor(i / 2) + 1;

			entries.push({
				userId: entryUserId as string,
				totalPoints,
				rank: entryRank,
			});
		}

		return entries;
	}

	async removeUser(userId: string, contestId: string): Promise<void> {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		await redis.zrem(leaderboardKey, userId);
	}

	async clearLeaderboard(contestId: string): Promise<void> {
		const leaderboardKey = this.getLeaderboardKey(contestId);
		await redis.del(leaderboardKey);
	}

	// sync redis leaderboard with database 
	async syncLeaderboard(contestId: string) {
		const userContests = await prisma.userContest.findMany({
			where: { contestId },
			select: {
				userId: true,
				totalPoints: true
			}
		});

		const leaderboardKey = this.getLeaderboardKey(contestId);

		await redis.del(leaderboardKey);

		if (userContests.length > 0) {
			const entries = userContests.flatMap(uc => [uc.totalPoints, uc.userId]);
			await redis.zadd(leaderboardKey, ...entries);
		}

		return {
			synced: userContests.length,
			contestId,
		};
	}
}

export default new LeaderboardService();
