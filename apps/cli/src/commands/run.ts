import { Command, Args } from "@oclif/core";
import { isAuthenticated } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { createSpinner, success, error, info, warn } from "../utils/helpers.js";
import { join } from "path";
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "fs";
import { execa } from "execa";
import { createHash } from "crypto";
import axios from "axios";
import inquirer from "inquirer";

export default class Run extends Command {
    static description = "Run tests for a chapter";

    static args = {
        chapterUuid: Args.string({
            description: "Chapter UUID to run tests for",
            required: true,
        }),
    };

    async run() {
        const { args } = await this.parse(Run);

        // Check authentication
        if (!isAuthenticated()) {
            error("Please login first: devblitz login");
            this.exit(1);
        }

        const { chapterUuid } = args;
        const cwd = process.cwd();

        try {
            // Step 1: Verify project is initialized
            const configPath = join(cwd, ".devblitz", "config.json");
            if (!existsSync(configPath)) {
                error(
                    "Project not initialized. Run 'devblitz init <contest-id>' first"
                );
                this.exit(1);
            }

            // Verify config is valid JSON (contestId available in config.contestId if needed)
            JSON.parse(readFileSync(configPath, "utf-8"));

            // Step 2: Fetch test file from API
            const fetchSpinner = createSpinner("Fetching test file...").start();
            const testFileResponse = await apiRequest<{
                success: boolean;
                data: {
                    downloadUrl: string;
                    hash: string;
                    contentType: string;
                    expiresIn: number;
                    chapterUuid: string;
                    chapterName: string;
                };
            }>("get", `/api/contest/chapters/${chapterUuid}/test-file`);

            if (!testFileResponse.success || !testFileResponse.data) {
                fetchSpinner.fail("Failed to fetch test file");
                throw new Error("Invalid response from server");
            }

            const {
                downloadUrl,
                hash: expectedHash,
                chapterName,
            } = testFileResponse.data;
            fetchSpinner.succeed("Test file fetched");

            // Step 3: Download test file content
            const downloadSpinner = createSpinner(
                "Downloading test file..."
            ).start();
            const fileResponse = await axios.get(downloadUrl, {
                responseType: "text",
            });
            const testFileContent = fileResponse.data;
            downloadSpinner.succeed("Test file downloaded");

            // Step 4: Verify hash
            const verifySpinner = createSpinner(
                "Verifying test file integrity..."
            ).start();
            const actualHash = createHash("sha256")
                .update(testFileContent)
                .digest("hex");

            if (actualHash !== expectedHash) {
                verifySpinner.fail("Test file hash mismatch!");
                error("Downloaded file may be corrupted. Please try again.");
                this.exit(1);
            }
            verifySpinner.succeed("Test file verified");

            // Step 5: Determine test directory (Vitest convention)
            // Vitest typically uses: tests/, __tests__/, or *.test.ts files anywhere
            const possibleTestDirs = [
                join(cwd, "tests"),
                join(cwd, "__tests__"),
                join(cwd, "src", "tests"),
                join(cwd, "src", "__tests__"),
            ];

            // Check if vitest.config.ts exists to understand test structure
            const vitestConfigPath = join(cwd, "vitest.config.ts");
            let testDir: string | null = null;

            if (existsSync(vitestConfigPath)) {
                // Read vitest config to see if it specifies test directories
                const vitestConfig = readFileSync(vitestConfigPath, "utf-8");
                // Look for include patterns or test directories
                if (
                    vitestConfig.includes("tests") ||
                    vitestConfig.includes("__tests__")
                ) {
                    testDir =
                        possibleTestDirs.find((dir) => existsSync(dir)) || null;
                }
            }

            // If no test dir found, check for existing test files
            if (!testDir) {
                testDir =
                    possibleTestDirs.find((dir) => existsSync(dir)) || null;
            }

            // If still no test dir, create one (Vitest convention: tests/)
            if (!testDir) {
                testDir = join(cwd, "tests");
                mkdirSync(testDir, { recursive: true });
                info(`Created test directory: ${testDir}`);
            }

            // Step 6: Write test file to disk
            const writeSpinner = createSpinner("Writing test file...").start();
            const testFilePath = join(
                testDir,
                `chapter-${chapterUuid}.test.ts`
            );
            writeFileSync(testFilePath, testFileContent, "utf-8");
            writeSpinner.succeed(`Test file written to ${testFilePath}`);

            // Step 7: Check if @devblitz/testkit needs to be installed
            const packageJsonPath = join(cwd, "package.json");
            if (existsSync(packageJsonPath)) {
                const packageJson = JSON.parse(
                    readFileSync(packageJsonPath, "utf-8")
                );
                const hasTestkit =
                    packageJson.dependencies?.["@devblitz/testkit"] ||
                    packageJson.devDependencies?.["@devblitz/testkit"];

                if (
                    !hasTestkit &&
                    testFileContent.includes("@devblitz/testkit")
                ) {
                    const { installTestkit } = await inquirer.prompt([
                        {
                            type: "confirm",
                            name: "installTestkit",
                            message:
                                "Test file requires @devblitz/testkit. Install it now?",
                            default: true,
                        },
                    ]);

                    if (installTestkit) {
                        const installSpinner = createSpinner(
                            "Installing @devblitz/testkit..."
                        ).start();

                        try {
                            // Determine package manager
                            let packageManager = "npm";
                            try {
                                await execa("npm", ["--version"], { cwd });
                            } catch {
                                try {
                                    await execa("bun", ["--version"], { cwd });
                                    packageManager = "bun";
                                } catch {
                                    await execa("pnpm", ["--version"], { cwd });
                                    packageManager = "pnpm";
                                }
                            }

                            const installCmd =
                                packageManager === "bun"
                                    ? "bun"
                                    : packageManager;

                            const installArgs =
                                packageManager === "bun"
                                    ? ["add", "-d", "@devblitz/testkit"]
                                    : ["add", "-D", "@devblitz/testkit"];

                            await execa(installCmd, installArgs, { cwd });
                            installSpinner.succeed(
                                "@devblitz/testkit installed"
                            );
                        } catch (err: any) {
                            installSpinner.fail(
                                "Failed to install @devblitz/testkit"
                            );
                            warn("You may need to install it manually");
                        }
                    }
                }
            }

            // Step 8: Run Vitest tests
            info(`Running tests for chapter: ${chapterName}`);
            const runSpinner = createSpinner("Running Vitest...").start();

            try {
                // Determine package manager
                let packageManager = "npm";
                try {
                    await execa("npm", ["--version"], { cwd });
                } catch {
                    try {
                        await execa("bun", ["--version"], { cwd });
                        packageManager = "bun";
                    } catch {
                        await execa("pnpm", ["--version"], { cwd });
                        packageManager = "pnpm";
                    }
                }

                // Check package.json for test script
                const packageJson = existsSync(packageJsonPath)
                    ? JSON.parse(readFileSync(packageJsonPath, "utf-8"))
                    : {};

                const hasTestScript = packageJson.scripts?.test;

                // Build vitest command
                let testCommand: string;
                let testArgs: string[];

                if (
                    hasTestScript &&
                    packageJson.scripts.test.includes("vitest")
                ) {
                    // Use npm/pnpm/bun test script
                    testCommand =
                        packageManager === "bun" ? "bun" : packageManager;
                    testArgs = ["test"];
                } else {
                    // Run vitest directly
                    testCommand = "npx";
                    testArgs = ["vitest", "run", testFilePath];
                }

                // Run Vitest with the test file
                // Note: result is not used since stdio: "inherit" shows output directly
                // Reserved for future use (e.g., parsing test results for submission)
                await execa(testCommand, testArgs, {
                    cwd,
                    timeout: 120000, // 2 minute timeout
                    stdio: "inherit", // Show test output in real-time
                });

                runSpinner.succeed("Tests completed");
                success(`Tests executed for chapter: ${chapterName}`);
                info(`Test file: ${testFilePath}`);

                // Optional: Parse results for future submission
                // Vitest can output JSON with --reporter=json flag
            } catch (err: any) {
                runSpinner.fail("Tests failed or encountered errors");

                // Vitest exits with non-zero on test failures, which is expected
                if (err.exitCode === 1) {
                    info("Some tests failed. Review the output above.");
                    // Don't exit - let user see results
                } else {
                    error(`Test execution error: ${err.message}`);
                    if (err.stderr) {
                        console.error(err.stderr);
                    }
                    this.exit(1);
                }
            }
        } catch (err: any) {
            if (err.response?.status === 409) {
                error(
                    `Test file is not ready yet. Status: ${
                        err.response.data?.data?.status || "UNKNOWN"
                    }`
                );
            } else if (err.response?.status === 404) {
                error("Chapter not found or you don't have access to it");
            } else if (err.response?.status === 403) {
                error("You must join the contest to access test files");
            } else {
                error(err.message || "Failed to run tests");
            }
            this.exit(1);
        }
    }
}
