"use client";

import type { Session } from "@/lib/auth-client";

interface OrganizerDashboardProps {
  session: Session;
}

export default function OrganizerDashboard({ session }: OrganizerDashboardProps) {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Organizer Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {session.user.name}!
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">My Contests</h2>
          <p className="text-muted-foreground">
            Create and manage your contests
          </p>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">Participants</h2>
          <p className="text-muted-foreground">
            View registered participants
          </p>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-xl font-semibold">Analytics</h2>
          <p className="text-muted-foreground">
            Track contest performance and stats
          </p>
        </div>
      </div>
    </div>
  );
}
