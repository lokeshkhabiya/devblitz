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
			const chapters = contest.chapters.map((chapter, index) => {
				const maxPoints = chapter.tests.reduce((sum, t) => sum + t.points, 0);
				return {
					id: chapter.id,
					uuid: chapter.uuid,
					name: chapter.name,
					order: chapter.order,
					totalTests: chapter.tests.length,
					passedTests: 0,
					earnedPoints: 0,
					maxPoints,
					status: index === 0 ? "in-progress" : "locked" as const,
					isUnlocked: index === 0,
					minPassThreshold: chapter.minPassThreshold,
					testFileStatus: chapter.testFileStatus || "NONE"
				};
			});

			return {
				contest: {
					id: contest.id,
					name: contest.name,
					status: contest.status,
					startDate: contest.startDate,
					endDate: contest.endDate,
					isTimed: contest.isTimed,
					rulesJson: contest.rulesJson,
				},
				participant: {
					totalScore: 0,
					rank: 0,
					totalParticipants: 0,
					chaptersCompleted: 0,
					totalChapters: contest.chapters.length
				},
				chapters,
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

		// Build chapters array with progress information
		const chapters = contest.chapters.map((chapter, index) => {
			const chapterTests = chapter.tests;
			const chapterTestIds = chapterTests.map(t => t.id);

			// Get test results for this chapter
			const chapterTestResults = userContest.testResults.filter(
				result => chapterTestIds.includes(result.testId)
			);

			// Calculate passed tests and points
			const passedTests = chapterTestResults.filter(r => r.passed).length;
			const earnedPoints = chapterTestResults
				.filter(r => r.passed)
				.reduce((sum, r) => {
					const test = chapterTests.find(t => t.id === r.testId);
					return sum + (test?.points || 0);
				}, 0);
			const maxPoints = chapterTests.reduce((sum, t) => sum + t.points, 0);

			// Determine if chapter is unlocked
			// Chapter 1 is always unlocked when contest starts
			let isUnlocked = index === 0;

			if (index > 0) {
				// Check if previous chapter meets minPassThreshold
				const previousChapter = contest.chapters[index - 1];
				const previousChapterTestIds = previousChapter?.tests?.map(t => t.id);
				const previousChapterResults = userContest.testResults.filter(
					result => previousChapterTestIds?.includes(result.testId) || false
				);
				const previousPassedTests = previousChapterResults.filter(r => r.passed).length;
				const previousTotalTests = previousChapter?.tests?.length;

				if (previousTotalTests && previousTotalTests > 0) {
					const passRate = (previousPassedTests / previousTotalTests) * 100;
					isUnlocked = passRate >= previousChapter?.minPassThreshold;
				}
			}

			// Determine status
			let status: "locked" | "in-progress" | "completed" = "locked";
			if (isUnlocked) {
				const passRate = chapterTests.length > 0
					? (passedTests / chapterTests.length) * 100
					: 0;

				if (passRate >= chapter.minPassThreshold && passedTests === chapterTests.length) {
					status = "completed";
				} else if (passedTests > 0) {
					status = "in-progress";
				} else {
					status = "in-progress"; // Unlocked but not started
				}
			}

			return {
				id: chapter.id,
				uuid: chapter.uuid,
				name: chapter.name,
				order: chapter.order,
				totalTests: chapterTests.length,
				passedTests,
				earnedPoints,
				maxPoints,
				status,
				isUnlocked,
				minPassThreshold: chapter.minPassThreshold,
				testFileStatus: chapter.testFileStatus || "NONE"
			};
		});

		return {
			contest: {
				id: contest.id,
				name: contest.name,
				status: contest.status,
				startDate: contest.startDate,
				endDate: contest.endDate,
				isTimed: contest.isTimed,
				rulesJson: contest.rulesJson,
			},
			participant: {
				totalScore: userContest.totalPoints,
				rank,
				totalParticipants,
				chaptersCompleted,
				totalChapters: contest.chapters.length
			},
			chapters,
			recentSubmissions: recentSubmissions.slice(0, 3).map(sub => ({
				chapterName: sub.chapterName,
				passed: sub.passed,
				total: sub.total,
				submittedAt: sub.submittedAt
			}))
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

	async getGlobalDashboardStats(userId: string) {
		const userContests = await prisma.userContest.findMany({
			where: { userId },
			include: {
				contest: {
					include: {
						chapters: {
							include: { tests: true }
						}
					}
				},
				testResults: true
			}
		});

		let totalPoints = 0;
		let chaptersCompleted = 0;
		let totalChapters = 0;
		let bestRank = 0;

		for (const uc of userContests) {
			totalPoints += uc.totalPoints;
			totalChapters += uc.contest.chapters.length;

			// Count completed chapters
			for (const chapter of uc.contest.chapters) {
				const chapterTestIds = chapter.tests.map(t => t.id);
				if (chapterTestIds.length === 0) continue;
				const allPassed = chapterTestIds.every(testId =>
					uc.testResults.some(r => r.testId === testId && r.passed)
				);
				if (allPassed) chaptersCompleted++;
			}

			// Get rank for this contest
			const rank = await leaderboardService.getUserRank(userId, uc.contestId);
			if (rank > 0 && (bestRank === 0 || rank < bestRank)) {
				bestRank = rank;
			}
		}

		return {
			totalPoints,
			rank: bestRank,
			bestRank,
			contestsJoined: userContests.length,
			chaptersCompleted,
			totalChapters,
		};
	}

	async getGlobalRecentSubmissions(userId: string, limit: number = 5) {
		const testResults = await prisma.testResult.findMany({
			where: {
				userContest: { userId }
			},
			include: {
				test: {
					include: {
						chapter: {
							include: {
								contest: {
									select: { id: true, name: true }
								}
							}
						}
					}
				}
			},
			orderBy: { timestamp: 'desc' },
			take: limit * 10
		});

		// Group by chapter + timestamp
		const submissionMap = new Map<string, any>();

		for (const result of testResults) {
			const chapter = result.test.chapter;
			const contest = chapter.contest;
			const key = `${chapter.id}-${result.timestamp.getTime()}`;

			if (!submissionMap.has(key)) {
				submissionMap.set(key, {
					id: result.id,
					contestId: contest.id,
					contestName: contest.name,
					chapterId: chapter.id,
					chapterName: chapter.name,
					chapterUuid: chapter.uuid,
					score: 0,
					maxScore: 0,
					passedTests: 0,
					totalTests: 0,
					submittedAt: result.timestamp.toISOString(),
				});
			}

			const sub = submissionMap.get(key)!;
			sub.totalTests++;
			sub.maxScore += result.test.points;
			if (result.passed) {
				sub.passedTests++;
				sub.score += result.test.points;
			}
		}

		return Array.from(submissionMap.values())
			.slice(0, limit)
			.map(sub => ({
				...sub,
				percentage: sub.maxScore > 0 ? Math.round((sub.score / sub.maxScore) * 100) : 0,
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