import { Command, Args } from "@oclif/core";
import { isAuthenticated } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { createSpinner, success, error, info, warn } from "../utils/helpers.js";
import { join } from "path";
import {
    existsSync,
    mkdirSync,
    writeFileSync,
    readdirSync,
    statSync,
} from "fs";
import { execa } from "execa";
import fsExtra from "fs-extra";
import inquirer from "inquirer";

const { rmSync, copySync } = fsExtra;

const BOILERPLATE_REPO =
    "https://github.com/lokeshkhabiya/vitest-boilerplate.git";

export default class Init extends Command {
    static description = "Initialize a contest project with boilerplate code";

    static args = {
        contestId: Args.string({
            description: "Contest ID to initialize",
            required: true,
        }),
    };

    private cleanup(cwd: string) {
        const tempDir = join(cwd, ".devblitz-temp");
        if (existsSync(tempDir)) {
            try {
                rmSync(tempDir, { recursive: true, force: true });
            } catch (e) {
                // Ignore cleanup errors
            }
        }
    }

    async run() {
        const { args } = await this.parse(Init);

        // Check authentication
        if (!isAuthenticated()) {
            error("Please login first: devblitz login");
            this.exit(1);
        }

        const { contestId } = args;
        const cwd = process.cwd();

        try {
            // Step 1: Check if directory is empty (or has only .git)
            const files = readdirSync(cwd).filter(
                (f) => !f.startsWith(".") || f === ".git"
            );
            if (files.length > 0 && !files.includes(".git")) {
                const { proceed } = await inquirer.prompt([
                    {
                        type: "confirm",
                        name: "proceed",
                        message:
                            "Directory is not empty. Do you want to continue? (Files may be overwritten)",
                        default: false,
                    },
                ]);
                if (!proceed) {
                    info("Initialization cancelled");
                    return;
                }
            }

            // Step 2: Join the contest
            const joinSpinner = createSpinner("Joining contest...").start();
            try {
                await apiRequest("post", `/api/contest/${contestId}/join`);
                joinSpinner.succeed("Successfully joined contest");
            } catch (err: any) {
                joinSpinner.fail("Failed to join contest");
                if (
                    err.message.includes("already") ||
                    err.message.includes("registered")
                ) {
                    info("You're already registered for this contest");
                } else {
                    throw err;
                }
            }

            // Step 3: Clone boilerplate repository
            const cloneSpinner = createSpinner(
                "Cloning boilerplate repository..."
            ).start();
            try {
                // Check if git is available
                await execa("git", ["--version"], { cwd });

                // Clone the repo to a temp directory first
                const tempDir = join(cwd, ".devblitz-temp");
                if (existsSync(tempDir)) {
                    rmSync(tempDir, { recursive: true, force: true });
                }

                await execa("git", ["clone", BOILERPLATE_REPO, tempDir], {
                    cwd,
                });

                // Move files from temp directory to current directory
                const tempFiles = readdirSync(tempDir);
                for (const file of tempFiles) {
                    if (file !== ".git" && file !== ".devblitz-temp") {
                        const srcPath = join(tempDir, file);
                        const destPath = join(cwd, file);

                        // Skip if file already exists and is not a directory
                        if (
                            existsSync(destPath) &&
                            !statSync(destPath).isDirectory()
                        ) {
                            continue;
                        }

                        if (statSync(srcPath).isDirectory()) {
                            const isWindows = process.platform === "win32";
                            if (isWindows) {
                                await execa(
                                    "xcopy",
                                    [srcPath, destPath, "/E", "/I", "/Y"],
                                    {
                                        shell: true,
                                        cwd,
                                    }
                                );
                            } else {
                                await execa("cp", ["-r", srcPath, destPath], {
                                    shell: true,
                                    cwd,
                                });
                            }
                        } else {
                            copySync(srcPath, destPath);
                        }
                    }
                }

                // Clean up temp directory
                rmSync(tempDir, { recursive: true, force: true });

                cloneSpinner.succeed("Boilerplate cloned successfully");

                const packageJsonPath = join(cwd, "package.json");
                const vitestConfigPath = join(cwd, "vitest.config.ts");

                if (!existsSync(packageJsonPath)) {
                    this.cleanup(cwd);
                    error(
                        "Boilerplate repository structure is invalid - package.json not found"
                    );
                    this.exit(1);
                }

                // Optional: Warn if vitest config is missing
                if (!existsSync(vitestConfigPath)) {
                    warn(
                        "vitest.config.ts not found - tests may not run correctly"
                    );
                }
            } catch (err: any) {
                this.cleanup(cwd);
                cloneSpinner.fail("Failed to clone boilerplate");
                if (err.message.includes("git")) {
                    error(
                        "Git is not installed. Please install Git to use this command."
                    );
                } else {
                    error(err.message || "Failed to clone repository");
                }
                this.exit(1);
            }

            // Step 4: Create/update .devblitz directory and config
            const configSpinner = createSpinner(
                "Creating project configuration..."
            ).start();
            const devblitzDir = join(cwd, ".devblitz");
            if (!existsSync(devblitzDir)) {
                mkdirSync(devblitzDir, { recursive: true });
            }

            const config = {
                contestId,
                initializedAt: new Date().toISOString(),
                boilerplateRepo: BOILERPLATE_REPO,
            };

            writeFileSync(
                join(devblitzDir, "config.json"),
                JSON.stringify(config, null, 2)
            );
            configSpinner.succeed("Project configuration created");

            // Step 5: Install dependencies
            const installSpinner = createSpinner(
                "Installing dependencies..."
            ).start();
            let packageManager = "npm";
            try {
                // Check if package.json exists
                const packageJsonPath = join(cwd, "package.json");
                if (!existsSync(packageJsonPath)) {
                    installSpinner.fail("package.json not found after cloning");
                    throw new Error(
                        "Boilerplate repository structure is invalid"
                    );
                }

                // Install dependencies (try npm first, then bun, then pnpm)
                try {
                    await execa("npm", ["--version"], { cwd });
                } catch {
                    try {
                        await execa("bun", ["--version"], { cwd });
                        packageManager = "bun";
                    } catch {
                        try {
                            await execa("pnpm", ["--version"], { cwd });
                            packageManager = "pnpm";
                        } catch {
                            throw new Error(
                                "No package manager found (npm, bun, or pnpm)"
                            );
                        }
                    }
                }

                const installCmd =
                    packageManager === "bun" ? "bun" : packageManager;
                const installArgs =
                    packageManager === "bun" ? ["install"] : ["install"];

                await execa(installCmd, installArgs, {
                    cwd,
                    stdio: "pipe", // Suppress output for cleaner UX
                });
                installSpinner.succeed(
                    `Dependencies installed using ${packageManager}`
                );
            } catch (err: any) {
                installSpinner.fail("Failed to install dependencies");
                warn(
                    `You may need to run '${packageManager} install' manually`
                );
                warn(`Error: ${err.message}`);
            }

            success(`Contest project initialized for contest ${contestId}`);
            info("Boilerplate code is ready!");
            info("You can now run tests with: devblitz run <chapter-uuid>");
        } catch (err: any) {
            this.cleanup(cwd);
            error(err.message || "Initialization failed");
            this.exit(1);
        }
    }
}
