import cron from "node-cron";
import prisma from "@devblitz-v1/db";

export function startContestStatusScheduler() {
    // Run every minute
    cron.schedule("* * * * *", async () => {
        try {
            const now = new Date();

            // UPCOMING → ACTIVE: startDate has passed
            const activatedCount = await prisma.contest.updateMany({
                where: {
                    status: "UPCOMING",
                    startDate: { lte: now },
                },
                data: { status: "ACTIVE" },
            });

            if (activatedCount.count > 0) {
                console.log(`[Scheduler] Activated ${activatedCount.count} contest(s)`);
            }

            // ACTIVE → COMPLETED: endDate has passed
            const completedCount = await prisma.contest.updateMany({
                where: {
                    status: "ACTIVE",
                    endDate: { not: null, lte: now },
                },
                data: { status: "COMPLETED" },
            });

            if (completedCount.count > 0) {
                console.log(`[Scheduler] Completed ${completedCount.count} contest(s)`);
            }
        } catch (error) {
            console.error("[Scheduler] Error updating contest statuses:", error);
        }
    });

    console.log("[Scheduler] Contest status scheduler started (runs every minute)");
}
