"use client";

import { useState, useEffect } from "react";
import type { Session } from "@/lib/auth-client";
import type { Contest } from "@/types/contest";
import DashboardOverviewStats from "@/components/dashboard-overview-stats";
import ContestsTable from "@/components/contests-table";
import CreateContestDialog from "@/components/create-contest-dialog";
import { Button } from "@/components/ui/button";
import { Plus, ArrowUpRight } from "lucide-react";
import { getOrganizerDashboardStats } from "@/api/operations/organizer-apis";

interface OrganizerDashboardProps {
	session: Session;
	contests: Contest[];
}

export default function OrganizerDashboard({ session, contests }: OrganizerDashboardProps) {
	const [dialogOpen, setDialogOpen] = useState(false);
	const [dashboardStats, setDashboardStats] = useState<{
		totalContests: number;
		totalParticipants: number;
		totalChapters: number;
		totalTests: number;
		activeContests: number;
	} | null>(null);

	useEffect(() => {
		const fetchStats = async () => {
			try {
				const response = await getOrganizerDashboardStats();
				if (response.data) {
					setDashboardStats(response.data);
				}
			} catch {
				// Fallback to local calculation
			}
		};
		fetchStats();
	}, []);

	const statsData = dashboardStats
		? [
				{
					title: "Contests",
					value: String(dashboardStats.totalContests),
					change: `${dashboardStats.activeContests} active`,
					icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
					trend: `${dashboardStats.activeContests} active contests`,
					description: "Total number of contests in your organization",
				},
				{
					title: "Participants",
					value: String(dashboardStats.totalParticipants),
					change: "+0",
					icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
					trend: "Unique users enrolled",
					description: "Unique users enrolled in all contests",
				},
				{
					title: "Tests",
					value: String(dashboardStats.totalTests),
					change: "+0",
					icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
					trend: "Across all chapters",
					description: "Total tests across all chapters",
				},
				{
					title: "Chapters",
					value: String(dashboardStats.totalChapters),
					change: "+0",
					icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
					trend: "Across all contests",
					description: "Sum of all chapters in your contests",
				},
			]
		: undefined;

	return (
		<div className="container mx-auto p-6">
			<div className="mb-8 flex items-center justify-between">
				<div>
					<h1 className="text-2xl font-bold">Organizer Dashboard</h1>
					<p className="text-muted-foreground text-sm">
						Welcome back, {session.user.name}!
					</p>
				</div>
				<Button onClick={() => setDialogOpen(true)}>
					<Plus className="mr-2" />
					Create Contest
				</Button>
			</div>

			<DashboardOverviewStats stats={statsData} />

			<div className="mt-8">
				<h2 className="text-xl font-semibold mb-4">Your Contests</h2>
				<ContestsTable initialContests={contests} />
			</div>

			<CreateContestDialog open={dialogOpen} onOpenChange={setDialogOpen} />
		</div>
	);
}
