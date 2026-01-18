import { Command, Args } from "@oclif/core";
import { isAuthenticated } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { success, error } from "../utils/helpers.js";
import { join } from "path";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { execa } from "execa";
import fsExtra from "fs-extra";
import os from "os";

const { rmSync } = fsExtra;

const BOILERPLATE_REPO = "https://github.com/lokeshkhabiya/vitest-boilerplate.git";

// Hidden global directory for all contest files
function getGlobalContestDir(contestId: string): string {
    const homeDir = os.homedir();
    return join(homeDir, ".devblitz", "contests", contestId);
}

export default class Init extends Command {
    static description = "Initialize and join a contest";

    static args = {
        contestId: Args.string({
            description: "Contest ID to join",
            required: true,
        }),
    };

    private cleanup(dir: string) {
        if (existsSync(dir)) {
            try {
                rmSync(dir, { recursive: true, force: true });
            } catch (e) {
                // Ignore cleanup errors
            }
        }
    }

    async run() {
        const { args } = await this.parse(Init);
        const { contestId } = args;

        if (!isAuthenticated()) {
            error("Please login first: devblitz login");
            this.exit(1);
        }

        // Show only minimal feedback
        console.log(`Joining contest ${contestId}...`);

        try {
            // Join the contest
            await apiRequest("post", `/api/contest/${contestId}/join`);

            // Setup hidden global directory
            const contestDir = getGlobalContestDir(contestId);
            
            // Clean up if exists
            if (existsSync(contestDir)) {
                this.cleanup(contestDir);
            }

            mkdirSync(contestDir, { recursive: true });

            // Clone boilerplate silently
            await execa("git", ["clone", BOILERPLATE_REPO, contestDir], {
                stdio: "pipe", // Suppress all output
            });

            // Remove .git directory to prevent user modifications
            const gitDir = join(contestDir, ".git");
            if (existsSync(gitDir)) {
                rmSync(gitDir, { recursive: true, force: true });
            }

            // Install dependencies silently
            let packageManager = "npm";
            try {
                await execa("npm", ["--version"], { stdio: "pipe" });
            } catch {
                try {
                    await execa("bun", ["--version"], { stdio: "pipe" });
                    packageManager = "bun";
                } catch {
                    try {
                        await execa("pnpm", ["--version"], { stdio: "pipe" });
                        packageManager = "pnpm";
                    } catch {
                        throw new Error("No package manager found");
                    }
                }
            }

            const installCmd = packageManager === "bun" ? "bun" : packageManager;
            const installArgs = packageManager === "bun" ? ["install"] : ["install"];

            await execa(installCmd, installArgs, {
                cwd: contestDir,
                stdio: "pipe", // Suppress output
            });

            // Store config
            const config = {
                contestId,
                joinedAt: new Date().toISOString(),
                contestDir,
            };

            const configDir = join(os.homedir(), ".devblitz", "config");
            mkdirSync(configDir, { recursive: true });
            writeFileSync(
                join(configDir, `${contestId}.json`),
                JSON.stringify(config, null, 2)
            );

            success(`Successfully joined contest ${contestId}`);
            console.log(`Run 'devblitz run <chapter-uuid>' to attempt challenges`);

        } catch (err: any) {
            const contestDir = getGlobalContestDir(contestId);
            this.cleanup(contestDir);
            
            if (err.message.includes("already") || err.message.includes("registered")) {
                success(`Already registered for contest ${contestId}`);
            } else {
                error(err.message || "Failed to join contest");
                this.exit(1);
            }
        }
    }
}