import { Command } from "@oclif/core";
import { isAuthenticated, getCurrentUser } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { createSpinner, success, error, info, formatTimeRemaining } from "../utils/helpers.js";
import Table from "cli-table3";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export default class Status extends Command {
    static description = "Show your contest status and progress";

    async run() {
        // Check authentication
        if (!isAuthenticated()) {
            error("Please login first: devblitz login");
            this.exit(1);
        }

        const user = getCurrentUser();
        if (!user) {
            error("User information not found. Please login again.");
            this.exit(1);
        }

        try {
            // Get contest info from local config
            const configPath = join(process.cwd(), ".devblitz", "config.json");
            let contestId: string | null = null;
            
            if (existsSync(configPath)) {
                const config = JSON.parse(readFileSync(configPath, "utf-8"));
                contestId = config.contestId;
            }

            if (!contestId) {
                info("No contest initialized in this directory");
                info("Run 'devblitz init <contest-id>' to initialize a contest");
                return;
            }

            // Fetch contest details
            const contestSpinner = createSpinner("Fetching contest details...").start();
            
            // Note: This endpoint might need to be created or adjusted based on your API
            // For now, we'll try to get contest info
            let contest: any = null;
            try {
                // You may need to create a GET /api/contest/:id/participant-status endpoint
                // For now, we'll show basic info
                contest = await apiRequest("get", `/api/contest/status/${contestId}`);
            } catch (err: any) {
                contestSpinner.fail("Could not fetch contest details");
                // Continue with basic info
            }

            contestSpinner.succeed("Contest details loaded");

            // Display user info
            console.log("\n" + "=".repeat(50));
            console.log("Participant Information");
            console.log("=".repeat(50));
            const userTable = new Table();
            userTable.push(
                ["Email", user.email],
                ["Name", user.name || "N/A"],
                ["Role", user.role]
            );
            console.log(userTable.toString());

            // Display contest info
            if (contest?.data) {
                const contestData = contest.data;
                console.log("\n" + "=".repeat(50));
                console.log("Contest Information");
                console.log("=".repeat(50));
                const contestTable = new Table();
                
                const startDate = contestData.startDate 
                    ? new Date(contestData.startDate).toLocaleString()
                    : "Not started";
                const endDate = contestData.endDate
                    ? new Date(contestData.endDate).toLocaleString()
                    : "No end date";
                
                let timeRemaining = "N/A";
                if (contestData.endDate) {
                    const remaining = new Date(contestData.endDate).getTime() - Date.now();
                    timeRemaining = formatTimeRemaining(remaining);
                }

                contestTable.push(
                    ["Name", contestData.name],
                    ["Description", contestData.description || "N/A"],
                    ["Status", contestData.status],
                    ["Start Date", startDate],
                    ["End Date", endDate],
                    ["Time Remaining", timeRemaining]
                );
                console.log(contestTable.toString());

                // Show chapters if available
                if (contestData.chapters && contestData.chapters.length > 0) {
                    console.log("\n" + "=".repeat(50));
                    console.log("Chapters");
                    console.log("=".repeat(50));
                    const chapterTable = new Table({
                        head: ["Order", "Name", "Status", "Tests"],
                    });
                    
                    contestData.chapters.forEach((ch: any) => {
                        chapterTable.push([
                            ch.order,
                            ch.name,
                            ch.testFileStatus || "N/A",
                            ch.totalTests || 0,
                        ]);
                    });
                    console.log(chapterTable.toString());
                }
            }

            success("Status displayed successfully");
        } catch (err: any) {
            error(err.message || "Failed to fetch status");
            this.exit(1);
        }
    }
}