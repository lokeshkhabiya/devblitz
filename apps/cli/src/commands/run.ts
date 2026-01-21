import { Command, Args } from "@oclif/core";
import { isAuthenticated } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { success, error } from "../utils/helpers.js";
import { join, dirname, resolve } from "path";
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "fs";
import { execa } from "execa";
import { createHash } from "crypto";
import axios from "axios";
import os from "os";
import fsExtra from "fs-extra";
import { fileURLToPath } from "url";

function getGlobalContestDir(contestId: string): string {
    const homeDir = os.homedir();

    return join(homeDir, ".devblitz", "contests", contestId);
}

function getContestConfig(contestId: string): any {
    const configPath = join(os.homedir(), ".devblitz", "config", `${contestId}.json`)
    if (!existsSync(configPath)) {
        return null;
    }

    return JSON.parse(readFileSync(configPath, "utf-8"));
}

interface TestCase {
    testNumber: number;
    name: string;
    status: "passed" | "failed";
    duration?: number;
    error?: string;
}

interface TestResult {
    passed: number;
    failed: number;
    total: number;
    testCases: TestCase[];
    executionTime: number;
}

export default class Run extends Command {
    static description = "Run tests for a chapter";

    static args = {
        chapterUuid: Args.string({
            description: "Chapter UUID to run tests for",
            required: true,
        }),
    };

    private parseVitestJsonOutput(output: string): TestResult {
        const result: TestResult = {
            passed: 0,
            failed: 0,
            total: 0,
            testCases: [],
            executionTime: 0,
        };

        console.log(output);

        try {
            // Try to extract JSON from output
            // Vitest outputs JSON on a single line, so look for lines that start with {
            const lines = output.split('\n');
            let data: any = null;
            
            // Strategy 1: Find the line that contains the full JSON object
            // Look for a line that starts with { and contains numTotalTests
            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('{') && trimmed.includes('"numTotalTests"')) {
                    try {
                        data = JSON.parse(trimmed);
                        break;
                    } catch (e) {
                        // Continue searching
                    }
                }
            }
            
            // Strategy 2: If not found, try to find JSON with testResults
            if (!data) {
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('{') && trimmed.includes('"testResults"')) {
                        try {
                            data = JSON.parse(trimmed);
                            break;
                        } catch (e) {
                            // Continue searching
                        }
                    }
                }
            }
            
            // Strategy 3: Try regex-based extraction as fallback
            if (!data) {
                const jsonMatch = output.match(/\{[\s\S]*"numTotalTests"[\s\S]*\}/);
                if (jsonMatch) {
                    try {
                        data = JSON.parse(jsonMatch[0]);
                    } catch (e) {
                        // Continue to fallback
                    }
                }
            }

            if (data) {
                // Use root-level counts if available (most reliable)
                if (typeof data.numTotalTests === "number" && data.numTotalTests > 0) {
                    result.total = data.numTotalTests;
                    result.passed = data.numPassedTests || 0;
                    result.failed = data.numFailedTests || 0;
                }

                if (data.testResults && Array.isArray(data.testResults)) {
                    let testNumber = 0;

                    data.testResults.forEach((file: any) => {
                        if (file.assertionResults && Array.isArray(file.assertionResults)) {
                            file.assertionResults.forEach((test: any) => {
                                testNumber++;

                                const testCase: TestCase = {
                                    testNumber,
                                    name: test.title || test.fullName || `Test ${testNumber}`,
                                    status: test.status === "passed" ? "passed" : "failed",
                                    duration: test.duration || 0,
                                };

                                if (testCase.status === "failed") {
                                    // Extract error type from failure message
                                    const errorMatch = test.failureMessages?.[0]?.match(/(\w+Error)/);
                                    testCase.error = errorMatch ? errorMatch[1] : "AssertionError";
                                }

                                result.testCases.push(testCase);
                            });
                        }
                    });

                    // If we didn't get counts from root level, calculate from test cases
                    if (result.total === 0 && result.testCases.length > 0) {
                        result.total = result.testCases.length;
                        result.passed = result.testCases.filter(tc => tc.status === "passed").length;
                        result.failed = result.testCases.filter(tc => tc.status === "failed").length;
                    }

                    result.executionTime = data.testResults.reduce(
                        (sum: number, file: any) => sum + (file.duration || 0),
                        0
                    );
                }
            }
        } catch (err) {
            // Fall back to text parsing if JSON parsing fails
            return this.parseVitestTextOutput(output);
        }

        return result;
    }

    private parseVitestTextOutput(output: string): TestResult {
        const result: TestResult = {
            passed: 0,
            failed: 0,
            total: 0,
            testCases: [],
            executionTime: 0,
        };

        try {
            const lines = output.split('\n');
            let testNumber = 0;

            for (const line of lines) {
                // Match test result lines like:
                // ✓ should return sum of two numbers (12ms)
                // ✗ should handle edge cases (15ms)
                const testMatch = line.match(/^[\s]*(✓|✗|PASS|FAIL)\s+(.+?)\s*(?:\((\d+)ms\))?$/);

                if (testMatch) {
                    testNumber++;
                    const isPassed = testMatch[1] === '✓' || testMatch[1] === 'PASS';
                    const testName = testMatch[2]?.trim() || `Test ${testNumber}`;
                    const duration = testMatch[3] ? parseInt(testMatch[3]) : undefined;

                    const testCase: TestCase = {
                        testNumber,
                        name: testName,
                        status: isPassed ? "passed" : "failed",
                        duration,
                    };

                    if (!isPassed) {
                        result.failed++;
                        // Try to find error type in subsequent lines
                        testCase.error = "AssertionError";
                    } else {
                        result.passed++;
                    }

                    result.testCases.push(testCase);
                }

                // Match summary line: "Tests  8 passed | 2 failed (10)"
                const summaryMatch = line.match(/Tests\s+(\d+)\s+passed.*?(\d+)\s+failed/);
                if (summaryMatch && summaryMatch[1] && summaryMatch[2]) {
                    result.passed = parseInt(summaryMatch[1]);
                    result.failed = parseInt(summaryMatch[2]);
                    result.total = result.passed + result.failed;
                }

                // Match execution time: "Time  129ms"
                const timeMatch = line.match(/Time\s+(\d+)ms/);
                if (timeMatch && timeMatch[1]) {
                    result.executionTime = parseInt(timeMatch[1]);
                }
            }

            // If we didn't get test cases but got summary, create placeholder test cases
            if (result.testCases.length === 0 && result.total > 0) {
                for (let i = 1; i <= result.total; i++) {
                    result.testCases.push({
                        testNumber: i,
                        name: `Test ${i}`,
                        status: i <= result.passed ? "passed" : "failed",
                    });
                }
            }

        } catch (err) {
            console.error("Error parsing test output:", err);
        }

        return result;
    }

    async run() {
        const { args } = await this.parse(Run);

        if (!isAuthenticated()) {
            error("Please login first: devblitz login");
            this.exit(1);
        }

        const { chapterUuid } = args;

        console.log("Running tests...");

        try {
            const testFileResponse = await apiRequest<{
                success: boolean;
                data: {
                    downloadUrl: string;
                    hash: string;
                    contestId: string;
                    chapterName: string;
                };
            }>("get", `/api/contest/chapters/${chapterUuid}/test-file`);

            if (!testFileResponse.success || !testFileResponse.data) {
                throw new Error("Failed to fetch test file");
            }

            const { downloadUrl, hash: expectedHash, contestId, chapterName } = testFileResponse.data;

            const contestConfig = getContestConfig(contestId);
            if (!contestConfig) {
                error(`Contest ${contestId} not initialized. Run 'devblitz init ${contestId}' first`);
                this.exit(1);
            }

            const contestDir = getGlobalContestDir(contestId);
            if (!existsSync(contestDir)) {
                error(`Contest directory not found. Run 'devblitz init ${contestId}' again`);
                this.exit(1);
            }

            const fileResponse = await axios.get(downloadUrl, {
                responseType: "text",
            });
            const testFileContent = fileResponse.data;

            const actualHash = createHash("sha256")
                .update(testFileContent)
                .digest("hex");

            if (actualHash !== expectedHash) {
                error("Test file verification failed. Please try again.");
                this.exit(1);
            }

            const testsDir = join(contestDir, "tests");
            if (!existsSync(testsDir)) {
                mkdirSync(testsDir, { recursive: true });
            }

            const testFilePath = join(testsDir, `chapter-${chapterUuid}.test.ts`);
            writeFileSync(testFilePath, testFileContent, "utf-8");

            const packageJsonPath = join(contestDir, "package.json");
            if (existsSync(packageJsonPath)) {
                const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
                const hasTestkit =
                    packageJson.dependencies?.["@devblitz/testkit"] ||
                    packageJson.devDependencies?.["@devblitz/testkit"];

                if (!hasTestkit && testFileContent.includes("@devblitz/testkit")) {
                    // Copy testkit package from CLI's node_modules or workspace
                    // Find the testkit package location - try multiple strategies
                    let testkitSourceDir: string | null = null;
                    
                    // Strategy 1: Check environment variable (for local testing)
                    const envTestkitPath = process.env.DEVBLITZ_TESTKIT_PATH;
                    if (envTestkitPath && existsSync(envTestkitPath)) {
                        testkitSourceDir = envTestkitPath;
                    }
                    
                    // Strategy 2: Find from current file location (when running from dist/)
                    if (!testkitSourceDir) {
                        const currentFileUrl = import.meta.url;
                        const currentFilePath = fileURLToPath(currentFileUrl);
                        const cliCommandsDir = dirname(currentFilePath);
                        const cliSrcDir = dirname(cliCommandsDir);
                        const cliPackageDir = dirname(dirname(cliSrcDir));
                        
                        // Check CLI's node_modules first
                        const cliNodeModulesTestkit = join(cliPackageDir, "node_modules", "@devblitz", "testkit");
                        if (existsSync(cliNodeModulesTestkit)) {
                            testkitSourceDir = cliNodeModulesTestkit;
                        } else {
                            // Check workspace location relative to CLI package
                            const workspaceRoot = join(cliPackageDir, "..", "..");
                            const workspaceTestkit = join(workspaceRoot, "apps", "testkit");
                            if (existsSync(workspaceTestkit)) {
                                testkitSourceDir = workspaceTestkit;
                            }
                        }
                    }
                    
                    // Strategy 3: Find workspace root from process.cwd() (for local dev)
                    if (!testkitSourceDir) {
                        let cwd = process.cwd();
                        const root = resolve("/");
                        while (cwd !== root) {
                            const testkitPath = join(cwd, "apps", "testkit");
                            if (existsSync(testkitPath)) {
                                testkitSourceDir = testkitPath;
                                break;
                            }
                            const parent = resolve(cwd, "..");
                            if (parent === cwd) break;
                            cwd = parent;
                        }
                    }
                    
                    if (!testkitSourceDir || !existsSync(testkitSourceDir)) {
                        error("Testkit package not found. Please ensure @devblitz/testkit is installed or the workspace is properly set up.");
                        error(`Searched locations:`);
                        error(`  - DEVBLITZ_TESTKIT_PATH env var: ${process.env.DEVBLITZ_TESTKIT_PATH || "not set"}`);
                        error(`  - Workspace root from cwd: ${process.cwd()}`);
                        this.exit(1);
                    }
                    
                    const testkitDestDir = join(contestDir, "node_modules", "@devblitz", "testkit");
                    mkdirSync(testkitDestDir, { recursive: true });
                    
                    // Copy package.json
                    const testkitPackageJson = JSON.parse(readFileSync(join(testkitSourceDir, "package.json"), "utf-8"));
                    // Remove workspace dependencies that won't work outside the monorepo
                    const cleanPackageJson = {
                        ...testkitPackageJson,
                        devDependencies: {},
                    };
                    writeFileSync(join(testkitDestDir, "package.json"), JSON.stringify(cleanPackageJson, null, 2));
                    
                    // Copy dist directory
                    const distSource = join(testkitSourceDir, "dist");
                    const distDest = join(testkitDestDir, "dist");
                    if (existsSync(distSource)) {
                        fsExtra.copySync(distSource, distDest);
                    } else {
                        error("Testkit dist directory not found. Please build testkit first: pnpm build");
                        this.exit(1);
                    }
                }
            }

            // Run tests with JSON reporter
            const testCommand = "npx";
            const testArgs = [
                "vitest",
                "run",
                testFilePath,
                "--reporter=json",
                "--reporter=verbose", // Keep verbose for fallback parsing
                "--no-coverage",
            ];

            let testOutput = "";
            const startTime = Date.now();

            try {
                const result = await execa(testCommand, testArgs, {
                    cwd: contestDir,
                    timeout: 120000,
                    stdio: "pipe",
                    reject: false,
                });

                testOutput = result.stdout + "\n" + result.stderr;
            } catch (err: any) {
                testOutput = (err.stdout || "") + "\n" + (err.stderr || "");
            }

            const endTime = Date.now();

            // Parse detailed results
            const results = this.parseVitestJsonOutput(testOutput);

            // Use actual execution time if parsing didn't capture it
            if (!results.executionTime) {
                results.executionTime = endTime - startTime;
            }

            // Display minimal results (user-facing)
            console.log("\n" + "=".repeat(50));
            console.log(`Chapter: ${chapterName}`);
            console.log("=".repeat(50));
            console.log(`Total Tests: ${results.total}`);
            console.log(`Passed: ${results.passed}`);
            console.log(`Failed: ${results.failed}`);
            console.log("=".repeat(50) + "\n");

            // Submit detailed results to backend
            try {
                const submissionResponse = await apiRequest<{
                    success: boolean;
                    data: {
                        submissionId: string;
                        score: number;
                        rank: number;
                        improvement?: {
                            scoreDelta: number;
                            rankDelta: number;
                        };
                    };
                }>("post", `/api/contest/chapters/${chapterUuid}/submit`, {
                    passed: results.passed,
                    failed: results.failed,
                    total: results.total,
                    testCases: results.testCases,
                    executionTime: results.executionTime,
                    timestamp: new Date().toISOString(),
                });

                if (submissionResponse.success && submissionResponse.data) {
                    success("Results submitted to leaderboard");

                    const { rank, improvement } = submissionResponse.data;
                    console.log(`Your rank: #${rank}`);

                    if (improvement) {
                        if (improvement.scoreDelta > 0) {
                            success(`Score improved by ${improvement.scoreDelta} test(s)!`);
                        }
                        if (improvement.rankDelta < 0) {
                            success(`Rank improved by ${Math.abs(improvement.rankDelta)} position(s)!`);
                        }
                    }
                }
            } catch (submitErr: any) {
                error("Failed to submit results: " + submitErr.message);
            }

            if (results.passed === results.total && results.total > 0) {
                success("All tests passed! 🎉");
            } else if (results.passed > 0) {
                console.log("Keep going! You're making progress. 💪");
            } else {
                console.log("Don't give up! Review the requirements and try again. 🔥");
            }

        } catch (err: any) {
            if (err.response?.status === 404) {
                error("Chapter not found or you don't have access");
            } else if (err.response?.status === 403) {
                error("You must join the contest first");
            } else {
                error(err.message || "Failed to run tests");
            }
            this.exit(1);
        }
    }
}