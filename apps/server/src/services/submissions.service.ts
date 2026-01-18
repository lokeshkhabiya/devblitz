import prisma from "@devblitz-v1/db";
import leaderboardService from "./leaderboard.service";

interface TestCaseSubmission {
	testNumber: number;
	name: string;
	status: 'passed' | 'failed';
	duration?: number;
	error?: string;
}

interface SubmissionPayload {
	passed: number;
	failed: number;
	total: number;
	testCases: TestCaseSubmission[];
	executionTime: number;
	timestamp: string;
}

interface SubmissionResponse {
	submissionId: string;
	score: number;
	maxScore: number;
	percentage: number;
	rank: number;
	totalParticipants: number;
	submittedAt: string;
	improvement?: {
		previousScore: number;
		scoreDelta: number;
		previousRank: number;
		rankDelta: number;
	};
	chapterStatus: 'in_progress' | 'completed';
}

export class SubmissionService {

	async handleSubmission(
		userId: string,
		chapterUuid: string,
		payload: SubmissionPayload
	): Promise<SubmissionResponse> {
		const chapter = await prisma.chapter.findUnique({
			where: {
				uuid: chapterUuid
			},
			include: {
				contest: true,
				tests: {
					orderBy: {
						createdAt: "asc"
					},
				},
			},
		});

		if (!chapter) {
			throw new Error("Chapter not found");
		}

		const userContest = await prisma.userContest.findUnique({
			where: {
				userId_contestId: {
					userId: userId,
					contestId: chapter.contestId
				}
			}
		})

		if (!userContest) {
			throw new Error("User contest not found");
		}

		const previousResults = await this.getPreviousResults(
			userContest.id,
			chapter.tests.map(t => t.id)
		);

		const previousScore = previousResults.filter(r => r.passed).length;
		const previousRank = await leaderboardService.getUserRank(userId, chapter.contestId);

		const testResults = await this.saveTestResults(
			userContest.id,
			chapter.tests,
			payload.testCases
		);

		const newTotalPoints = await this.recalculateUserPoints(userContest.id);

		await prisma.userContest.update({
			where: { id: userContest.id },
			data: {
				totalPoints: newTotalPoints,
				currentChapter: Math.max(userContest.currentChapter, chapter.order),
				updatedAt: new Date()
			}
		});

		await leaderboardService.updateUserScore(userId, chapter.contestId, newTotalPoints);

		const newRank = await leaderboardService.getUserRank(userId, chapter.contestId);
		const totalParticipants = await leaderboardService.getTotalParticipants(chapter.contestId);

		const allPassed = testResults.every((r: any) => r.passed);
		const chapterStatus = allPassed ? 'completed' : 'in_progress';

		return {
			submissionId: testResults[0]?.id || 'unknown',
			score: payload.passed,
			maxScore: payload.total,
			percentage: Math.round((payload.passed / payload.total) * 100),
			rank: newRank,
			totalParticipants,
			submittedAt: payload.timestamp,
			improvement: {
				previousScore,
				scoreDelta: payload.passed - previousScore,
				previousRank,
				rankDelta: newRank - previousRank
			},
			chapterStatus
		};
	}

	private async getPreviousResults(
		userContestId: string,
		testIds: string[]
	) {
		return await prisma.testResult.findMany({
			where: {
				userContestId,
				testId: { in: testIds }
			}
		});
	}


	private async saveTestResults(
		userContestId: string,
		tests: any[],
		testCases: TestCaseSubmission[]
	) {
		const results = [];

		for (let i = 0; i < tests.length; i++) {
			const test = tests[i];
			const testCase = testCases[i];

			const existingResult = await prisma.testResult.findFirst({
				where: {
					userContestId,
					testId: test.id
				}
			});

			const isPassed = testCase?.status === 'passed';
			const pointsEarned = isPassed ? test.points : 0;

			let failureDetails = null;
			if (!isPassed) {
				failureDetails = JSON.stringify({
					error: testCase?.error || 'Unknown error',
					duration: testCase?.duration,
					timestamp: new Date().toISOString(),
					attemptNumber: (existingResult?.attempts || 0) + 1
				});
			}

			const result = await prisma.testResult.upsert({
				where: {
					userContestId_testId: {
						userContestId,
						testId: test.id
					}
				},
				create: {
					userContestId,
					testId: test.id,
					passed: isPassed,
					pointsEarned,
					attempts: 1,
					failureDetails,
					viewed: false,
					timestamp: new Date()
				},
				update: {
					passed: isPassed,
					pointsEarned: isPassed ? test.points : existingResult?.pointsEarned || 0,
					attempts: (existingResult?.attempts || 0) + 1,
					failureDetails: isPassed ? null : failureDetails,
					timestamp: new Date()
				}
			});

			results.push(result);
		}

		return results;
	}

	private async recalculateUserPoints(userContestId: string): Promise<number> {
		const results = await prisma.testResult.findMany({
			where: { userContestId },
			include: { test: true }
		});

		const totalPoints = results.reduce((sum, result) => {
			return sum + result.pointsEarned;
		}, 0);

		return totalPoints;
	}

	async getSubmissionHistory(userId: string, chapterUuid: string) {
		const chapter = await prisma.chapter.findUnique({
			where: { uuid: chapterUuid },
			include: {
				tests: {
					orderBy: { createdAt: 'asc' }
				}
			}
		});

		if (!chapter) {
			throw new Error('Chapter not found');
		}

		const userContest = await prisma.userContest.findFirst({
			where: {
				userId,
				contestId: chapter.contestId
			}
		});

		if (!userContest) {
			return {
				chapter: {
					id: chapter.id,
					uuid: chapter.uuid,
					name: chapter.name,
					totalTests: chapter.tests.length
				},
				submissions: [],
				bestSubmission: null,
				totalAttempts: 0
			};
		}

		const testResults = await prisma.testResult.findMany({
			where: {
				userContestId: userContest.id,
				testId: { in: chapter.tests.map(t => t.id) }
			},
			include: {
				test: true
			},
			orderBy: {
				timestamp: 'desc'
			}
		});


		const submissionMap = new Map<string, any>();

		testResults.forEach(result => {
			const key = result.timestamp.toISOString();

			if (!submissionMap.has(key)) {
				submissionMap.set(key, {
					id: result.id,
					testCases: [],
					timestamp: result.timestamp
				});
			}

			submissionMap.get(key)!.testCases.push({
				testNumber: chapter.tests.findIndex(t => t.id === result.testId) + 1,
				status: result.passed ? 'passed' : 'failed'
			});
		});

		const submissions = Array.from(submissionMap.values()).map(sub => {
			const passed = sub.testCases.filter((t: any) => t.status === 'passed').length;
			const total = sub.testCases.length;

			return {
				id: sub.id,
				score: passed,
				total,
				percentage: Math.round((passed / total) * 100),
				submittedAt: sub.timestamp,
				testCases: sub.testCases
			};
		});

		const bestSubmission = submissions.reduce((best, current) => {
			if (!best || current.score > best.score) {
				return current;
			}
			return best;
		}, null as any);

		return {
			chapter: {
				uuid: chapter.uuid,
				name: chapter.name,
				totalTests: chapter.tests.length
			},
			submissions,
			bestSubmission,
			totalAttempts: testResults[0]?.attempts || 0
		};
	}

	async getParticipantStatus(userId: string, contestId: string) {
		const contest = await prisma.contest.findUnique({
			where: { id: contestId },
			include: {
				chapters: {
					include: {
						tests: true
					},
					orderBy: { order: 'asc' }
				}
			}
		})

		if (!contest) {
			throw new Error('Contest not found');
		}

		const userContest = await prisma.userContest.findFirst({
			where: {
				userId,
				contestId
			},
			include: {
				testResults: {
					include: {
						test: {
							include: {
								chapter: true
							}
						}
					}
				}
			}
		});

		if (!userContest) {
			// User hasn't joined the contest yet
			return {
				contest: {
					id: contest.id,
					name: contest.name,
					description: contest.description || '',
					status: contest.status,
					startDate: contest.startDate,
					endDate: contest.endDate
				},
				participant: {
					totalScore: 0,
					rank: 0,
					totalParticipants: 0,
					chaptersCompleted: 0,
					totalChapters: contest.chapters.length
				},
				recentSubmissions: []
			};
		}

		const chaptersCompleted = contest.chapters.filter(chapter => {
			const chapterTests = chapter.tests;
			const passedTests = userContest.testResults.filter(
				result => result.passed && chapterTests.some(t => t.id === result.testId)
			);
			return passedTests.length === chapterTests.length;
		}).length;

		const rank = await leaderboardService.getUserRank(userId, contestId);
		const totalParticipants = await leaderboardService.getTotalParticipants(contestId);

		const recentSubmissions = await this.getRecentSubmissions(userContest.id);

		return {
			contest: {
				id: contest.id,
				name: contest.name,
				description: contest.description || '',
				status: contest.status,
				startDate: contest.startDate,
				endDate: contest.endDate
			},
			participant: {
				totalScore: userContest.totalPoints,
				rank,
				totalParticipants,
				chaptersCompleted,
				totalChapters: contest.chapters.length
			},
			recentSubmissions
		};
	}

	async getRecentSubmissions(userContestId: string, limit: number = 5) {
		const testResults = await prisma.testResult.findMany({
			where: { userContestId },
			include: {
				test: {
					include: {
						chapter: true
					}
				}
			},
			orderBy: { timestamp: 'desc' },
			take: limit * 10
		});

		const submissionMap = new Map<string, any>();

		testResults.forEach(result => {
			const key = `${result.test.chapterId}-${result.timestamp.getTime()}`;

			if (!submissionMap.has(key)) {
				submissionMap.set(key, {
					chapterName: result.test.chapter.name,
					passed: 0,
					total: 0,
					submittedAt: result.timestamp
				});
			}

			const sub = submissionMap.get(key)!;
			sub.total++;
			if (result.passed) {
				sub.passed++;
			}
		});

		return Array.from(submissionMap.values())
			.slice(0, limit)
			.map(sub => ({
				chapterName: sub.chapterName,
				passed: sub.passed,
				total: sub.total,
				submittedAt: sub.submittedAt.toISOString()
			}));
	}

	async getChapterAnalytics(chapterUuid: string) {
		const chapter = await prisma.chapter.findUnique({
			where: { uuid: chapterUuid },
			include: {
				tests: {
					include: {
						testResults: true
					}
				}
			}
		});

		if (!chapter) {
			throw new Error('Chapter not found');
		}

		const analytics = chapter.tests.map((test, index) => {
			const totalAttempts = test.testResults.length;
			const passedAttempts = test.testResults.filter(r => r.passed).length;
			const passRate = totalAttempts > 0
				? Math.round((passedAttempts / totalAttempts) * 100)
				: 0;

			const avgAttempts = totalAttempts > 0
				? test.testResults.reduce((sum, r) => sum + r.attempts, 0) / totalAttempts
				: 0;

			return {
				testNumber: index + 1,
				description: test.description,
				difficulty: test.difficulty,
				totalAttempts,
				passedAttempts,
				failedAttempts: totalAttempts - passedAttempts,
				passRate,
				avgAttempts: Math.round(avgAttempts * 10) / 10,
				points: test.points
			};
		});

		return {
			chapterName: chapter.name,
			totalTests: chapter.tests.length,
			analytics
		};
	}
}

export default new SubmissionService();