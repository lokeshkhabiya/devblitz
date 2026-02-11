"use client";

import { useEffect, useState } from "react";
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

export default function ParticipantDashboard({ session }: ParticipantDashboardProps) {
  const [contestsData, setContestsData] = useState<{ contests: Contest[] } | null>(null);
  const [contestsError, setContestsError] = useState<Error | null>(null);
  const [statsData, setStatsData] = useState<DashboardStats | null>(null);
  const [submissionsData, setSubmissionsData] = useState<{ submissions: RecentSubmission[] } | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<{ entries: LeaderboardEntry[] } | null>(null);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    const fetchAllData = async () => {
      try {
        const [contestsRes, statsRes, submissionsRes, leaderboardRes] = await Promise.all([
          apiClient<{ contests: Contest[] }>("/api/contest/list"),
          apiClient<DashboardStats>("/api/participant/stats"),
          apiClient<{ submissions: RecentSubmission[] }>("/api/participant/recent-submissions"),
          apiClient<{ entries: LeaderboardEntry[] }>("/api/participant/leaderboard-preview"),
        ]);

        if (isMounted) {
          if (contestsRes.data) setContestsData(contestsRes.data);
          else setContestsError(new Error(contestsRes.message || "Failed to fetch contests"));

          if (statsRes.data) setStatsData(statsRes.data);
          if (submissionsRes.data) setSubmissionsData(submissionsRes.data);
          if (leaderboardRes.data) setLeaderboardData(leaderboardRes.data);
        }
      } catch (err) {
        if (isMounted) {
          setContestsError(err instanceof Error ? err : new Error("Failed to fetch data"));
        }
      }
    };

    fetchAllData();
    intervalId = setInterval(fetchAllData, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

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

  const isLoading = !contestsData && !contestsError && !statsData && !submissionsData && !leaderboardData;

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
            <Skeleton key={i} className="h-40 rounded-none" />
          ))}
        </div>
      ) : (
        stats && <DashboardOverviewStats stats={stats} />
      )}

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Contests */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-none" />
        ) : (
          <ActiveContestsCard contests={activeContests} />
        )}

        {/* Available Contests */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-none" />
        ) : (
          <UpcomingContestsCard contests={availableContests} />
        )}

        {/* Recent Submissions */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-none" />
        ) : (
          <RecentSubmissionsCard
            submissions={submissionsData?.submissions || []}
          />
        )}

        {/* Leaderboard Preview */}
        {isLoading ? (
          <Skeleton className="h-80 rounded-none" />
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
