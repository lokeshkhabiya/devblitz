"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import DashboardOverviewStats from "@/components/dashboard-overview-stats";
import { ActiveContestsCard } from "@/components/participant/active-contests-card";
import { UpcomingContestsCard } from "@/components/participant/upcoming-contests-card";
import { RecentSubmissionsCard } from "@/components/participant/recent-submissions-card";
import { LeaderboardPreviewCard } from "@/components/participant/leaderboard-preview-card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { Contest, DashboardStats, RecentSubmission, LeaderboardEntry } from "@/types/participant";

interface ParticipantDashboardProps {
  session: Session;
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const response = await apiClient<T>(url);
  if (!response.data) {
    throw new Error(response.message || response.error || "Failed to fetch data");
  }
  return response.data;
};

export default function ParticipantDashboard({ session }: ParticipantDashboardProps) {
  // Fetch dashboard data
  const { data: contestsData, error: contestsError } = useSWR<{ contests: Contest[] }>(
    "/api/contest/list",
    fetcher<{ contests: Contest[] }>,
    { refreshInterval: 30000 }
  );

  const { data: statsData } = useSWR<DashboardStats>(
    "/api/participant/stats",
    fetcher<DashboardStats>,
    { refreshInterval: 30000 }
  );

  const { data: submissionsData } = useSWR<{ submissions: RecentSubmission[] }>(
    "/api/participant/recent-submissions",
    fetcher<{ submissions: RecentSubmission[] }>,
    { refreshInterval: 30000 }
  );

  const { data: leaderboardData } = useSWR<{ entries: LeaderboardEntry[] }>(
    "/api/participant/leaderboard-preview",
    fetcher<{ entries: LeaderboardEntry[] }>,
    { refreshInterval: 30000 }
  );

  // Separate contests into active (joined) and available (not joined)
  const activeContests = contestsData?.contests?.filter((c) => c.isJoined) || [];
  const availableContests = contestsData?.contests || [];

  // Prepare stats for DashboardOverviewStats component
  const stats = statsData
    ? [
        {
          title: "Total Points",
          value: statsData.totalPoints.toString(),
          change: statsData.totalPoints > 0 ? `+${statsData.totalPoints}` : "0",
          icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
          trend: "Points earned across all contests",
          description: "Your cumulative score",
        },
        {
          title: "Current Rank",
          value: statsData.rank > 0 ? `#${statsData.rank}` : "-",
          change: statsData.bestRank > 0 ? `Best: #${statsData.bestRank}` : "-",
          icon:
            statsData.rank < statsData.bestRank ? (
              <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />
            ) : (
              <ArrowDownRight className="size-4 text-red-500 dark:text-red-400" />
            ),
          trend: "Your overall ranking",
          description: "Among all participants",
        },
        {
          title: "Contests Joined",
          value: statsData.contestsJoined.toString(),
          change: statsData.contestsJoined > 0 ? `+${statsData.contestsJoined}` : "0",
          icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
          trend: "Active contests",
          description: "Total contests you've joined",
        },
        {
          title: "Chapters Completed",
          value: statsData.chaptersCompleted.toString(),
          change: `${statsData.totalChapters - statsData.chaptersCompleted} remaining`,
          icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
          trend: `${statsData.chaptersCompleted}/${statsData.totalChapters} chapters`,
          description: "Progress across all contests",
        },
      ]
    : undefined;

  const isLoading = !contestsData && !contestsError;

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {session.user.name}!</p>
      </div>

      {/* Stats Overview */}
      {isLoading && !stats ? (
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : (
        stats && <DashboardOverviewStats stats={stats} />
      )}

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Contests */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : (
          <ActiveContestsCard contests={activeContests} />
        )}

        {/* Available Contests */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : (
          <UpcomingContestsCard contests={availableContests} />
        )}

        {/* Recent Submissions */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : (
          <RecentSubmissionsCard
            submissions={submissionsData?.submissions || []}
          />
        )}

        {/* Leaderboard Preview */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : (
          <LeaderboardPreviewCard
            entries={leaderboardData?.entries || []}
            contestId={activeContests[0]?.id}
          />
        )}
      </div>
    </div>
  );
}
