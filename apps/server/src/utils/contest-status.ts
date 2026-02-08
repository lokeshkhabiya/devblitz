import prisma from "@devblitz-v1/db";

/**
 * Ensures a contest's status reflects the current time relative to its startDate/endDate.
 * Returns the corrected status. Also updates DB if status was stale.
 */
export async function ensureContestStatusCurrent(contest: {
    id: string;
    status: string;
    startDate: Date | null;
    endDate: Date | null;
}): Promise<string> {
    const now = new Date();
    let newStatus = contest.status;

    if (contest.status === "UPCOMING" && contest.startDate && contest.startDate <= now) {
        newStatus = "ACTIVE";
    }

    if (contest.status === "ACTIVE" && contest.endDate && contest.endDate <= now) {
        newStatus = "COMPLETED";
    }

    if (newStatus !== contest.status) {
        await prisma.contest.update({
            where: { id: contest.id },
            data: { status: newStatus as any },
        });
    }

    return newStatus;
}
