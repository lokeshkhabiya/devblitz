"use client";

import type { Session } from "@/lib/auth-client";

interface ParticipantDashboardProps {
  session: Session;
}

export default function ParticipantDashboard({ session }: ParticipantDashboardProps) {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Participant Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {session.user.name}!
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">My Contests</h2>
          <p className="text-muted-foreground">
            View and join available contests
          </p>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">My Submissions</h2>
          <p className="text-muted-foreground">
            Track your submission history
          </p>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">Leaderboard</h2>
          <p className="text-muted-foreground">
            See how you rank among participants
          </p>
        </div>
      </div>
    </div>
  );
}
