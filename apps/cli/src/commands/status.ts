import { Command, Args } from "@oclif/core";
import { isAuthenticated, getCurrentUser } from "../utils/auth.js";
import { apiRequest } from "../utils/api.js";
import { createSpinner, success, error, info, formatTimeRemaining } from "../utils/helpers.js";
import Table from "cli-table3";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import os from "os";

function getContestConfig(contestId: string): any {
    const configPath = join(os.homedir(), ".devblitz", "config", `${contestId}.json`)
    if (!existsSync(configPath)) {
        return null;
    }

    return JSON.parse(readFileSync(configPath, "utf-8"));
}

export default class Status extends Command {
    static description = "Show your contest status and progress";

    static args = {
        contestId: Args.string({
            description: "Contest ID to check status for",
            required: true,
        }),
    };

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
            const { args } = await this.parse(Status);
            const { contestId } = args;

            if (!contestId) {
                error("Please provide a contest ID");
                info("Usage: devblitz status <contest-id>");
                info("Or run 'devblitz init <contest-id>' first to initialize a contest");
                this.exit(1);
            }

            // Verify contest is initialized
            const contestConfig = getContestConfig(contestId);
            if (!contestConfig) {
                error(`Contest ${contestId} not initialized`);
                info(`Run 'devblitz init ${contestId}' first`);
                this.exit(1);
            }

            // Fetch participant status
            const statusSpinner = createSpinner("Fetching your status...").start();
            
            let statusData: any = null;
            try {
                const response = await apiRequest<{ success: boolean; data: any }>("get", `/api/contest/${contestId}/participant-status`);
                if (response.success && response.data) {
                    statusData = response.data;
                } else {
                    throw new Error("Failed to fetch status");
                }
            } catch (err: any) {
                statusSpinner.fail("Could not fetch status");
                error(err.message || "Failed to fetch status");
                this.exit(1);
            }

            statusSpinner.succeed("Status loaded");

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
            if (statusData?.contest) {
                const contestData = statusData.contest;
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
            }

            // Display participant progress
            if (statusData?.participant) {
                const participant = statusData.participant;
                console.log("\n" + "=".repeat(50));
                console.log("Your Progress");
                console.log("=".repeat(50));
                const progressTable = new Table();
                
                progressTable.push(
                    ["Total Score", participant.totalScore || 0],
                    ["Rank", participant.rank > 0 ? `#${participant.rank}` : "Not ranked"],
                    ["Total Participants", participant.totalParticipants || 0],
                    ["Chapters Completed", `${participant.chaptersCompleted || 0} / ${participant.totalChapters || 0}`]
                );
                console.log(progressTable.toString());
            }

            // Display recent submissions
            if (statusData?.recentSubmissions && statusData.recentSubmissions.length > 0) {
                console.log("\n" + "=".repeat(50));
                console.log("Recent Submissions");
                console.log("=".repeat(50));
                const submissionTable = new Table({
                    head: ["Chapter", "Passed", "Total", "Submitted At"],
                });
                
                statusData.recentSubmissions.forEach((sub: any) => {
                    const submittedAt = new Date(sub.submittedAt).toLocaleString();
                    submissionTable.push([
                        sub.chapterName,
                        sub.passed,
                        sub.total,
                        submittedAt
                    ]);
                });
                console.log(submissionTable.toString());
            }

            success("Status displayed successfully");
        } catch (err: any) {
            error(err.message || "Failed to fetch status");
            this.exit(1);
        }
    }
}