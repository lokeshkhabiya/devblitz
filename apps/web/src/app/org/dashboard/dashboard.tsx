"use client";

import { useState } from "react";
import type { Session } from "@/lib/auth-client";
import type { Contest } from "@/types/contest";
import DashboardOverviewStats from "@/components/dashboard-overview-stats";
import ContestsTable from "@/components/contests-table";
import CreateContestDialog from "@/components/create-contest-dialog";
import { Button } from "@/components/ui/button";
import { Plus, ArrowUpRight } from "lucide-react";

interface OrganizerDashboardProps {
	session: Session;
	contests: Contest[];
}

export default function OrganizerDashboard({ session, contests }: OrganizerDashboardProps) {
	const [dialogOpen, setDialogOpen] = useState(false);

	// Calculate stats from contests
	const totalContests = contests.length;
	const activeContests = contests.filter((c) => c.status === "ACTIVE").length;
	const draftContests = contests.filter((c) => c.status === "DRAFT").length;
	const completedContests = contests.filter((c) => c.status === "COMPLETED").length;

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

			<DashboardOverviewStats />

			<div className="mt-8">
				<h2 className="text-xl font-semibold mb-4">Your Contests</h2>
				<ContestsTable initialContests={contests} />
			</div>

			<CreateContestDialog open={dialogOpen} onOpenChange={setDialogOpen} />
		</div>
	);
}
