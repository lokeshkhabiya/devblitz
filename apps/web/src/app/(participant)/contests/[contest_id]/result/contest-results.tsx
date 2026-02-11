"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { formatPoints } from "@/lib/participant-utils";
import { LeaderboardTable } from "@/components/participant/leaderboard-table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trophy,
  Medal,
  ArrowLeft,
  Crown,
  Star,
  Target,
  Layers,
  Users,
} from "lucide-react";
import type {
  LeaderboardEntry,
  ParticipantStatus,
} from "@/types/participant";

/** Raw leaderboard API response (server returns data.leaderboard, data.totalParticipants, etc.) */
interface LeaderboardApiData {
  leaderboard: Array<{
    rank: number;
    score: number;
    chaptersCompleted?: number;
    user: { id: string; name: string | null; email: string | null } | null;
  }>;
  totalParticipants: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

function mapLeaderboardApiToEntries(
  api: LeaderboardApiData | null,
  currentUserId: string | undefined
): LeaderboardEntry[] {
  if (!api?.leaderboard?.length) return [];
  return api.leaderboard.map((e) => ({
    rank: e.rank,
    userId: e.user?.id ?? "",
    userName: e.user?.name ?? "—",
    totalPoints: e.score,
    chaptersCompleted: e.chaptersCompleted ?? 0,
    lastUpdated: "",
    isCurrentUser: currentUserId ? e.user?.id === currentUserId : false,
  }));
}

interface ContestResultsProps {
  contestId: string;
  session: Session;
}

function PodiumPlace({
  entry,
  rank,
  height,
  delay,
}: {
  entry: LeaderboardEntry | undefined;
  rank: 1 | 2 | 3;
  height: string;
  delay: string;
}) {
  if (!entry) return null;

  const config = {
    1: {
      gradient: "from-yellow-500/20 via-amber-500/10 to-transparent",
      border: "border-yellow-500/40",
      glow: "shadow-yellow-500/20",
      accent: "text-yellow-500",
      bg: "bg-yellow-500/5",
      label: "1st",
      icon: <Crown className="size-6 text-yellow-500" />,
      ring: "ring-yellow-500/30",
    },
    2: {
      gradient: "from-slate-300/20 via-slate-400/10 to-transparent",
      border: "border-slate-400/40",
      glow: "shadow-slate-400/20",
      accent: "text-slate-400",
      bg: "bg-slate-400/5",
      label: "2nd",
      icon: <Medal className="size-5 text-slate-400" />,
      ring: "ring-slate-400/30",
    },
    3: {
      gradient: "from-amber-700/20 via-amber-800/10 to-transparent",
      border: "border-amber-700/40",
      glow: "shadow-amber-700/20",
      accent: "text-amber-600",
      bg: "bg-amber-700/5",
      label: "3rd",
      icon: <Medal className="size-5 text-amber-600" />,
      ring: "ring-amber-700/30",
    },
  }[rank];

  return (
    <div
      className="flex flex-col items-center gap-3 animate-in fade-in slide-in-from-bottom-4"
      style={{ animationDelay: delay, animationFillMode: "both", animationDuration: "600ms" }}
    >
      {/* Avatar / Icon area */}
      <div
        className={`
          relative flex items-center justify-center
          size-16 rounded-none border-2 ${config.border} ${config.bg}
          shadow-lg ${config.glow}
          ${rank === 1 ? "size-20 ring-2 " + config.ring : ""}
        `}
      >
        {config.icon}
        {rank === 1 && (
          <div className="absolute -top-2 -right-1">
            <Star className="size-4 text-yellow-500 fill-yellow-500" />
          </div>
        )}
      </div>

      {/* Name */}
      <div className="text-center">
        <p
          className={`font-semibold text-sm ${rank === 1 ? "text-base" : ""} ${
            entry.isCurrentUser ? "text-primary" : ""
          }`}
        >
          {entry.userName}
          {entry.isCurrentUser && (
            <span className="text-xs text-primary ml-1">(You)</span>
          )}
        </p>
      </div>

      {/* Podium block */}
      <div
        className={`
          relative w-28 sm:w-32 rounded-none border border-b-0
          ${config.border} ${config.bg}
          bg-gradient-to-t ${config.gradient}
          flex flex-col items-center justify-start pt-4 gap-1
          transition-all duration-500
        `}
        style={{ height }}
      >
        <span className={`text-2xl font-bold ${config.accent} tabular-nums`}>
          {config.label}
        </span>
        <span className="text-lg font-semibold tabular-nums">
          {formatPoints(entry.totalPoints)}
        </span>
        <span className="text-xs text-muted-foreground">points</span>
      </div>
    </div>
  );
}

export default function ContestResults({
  contestId,
  session,
}: ContestResultsProps) {
  const [leaderboardData, setLeaderboardData] =
    useState<LeaderboardApiData | null>(null);
  const [status, setStatus] = useState<ParticipantStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;
  const currentUserId = session?.user?.id;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [lbRes, statusRes] = await Promise.all([
          apiClient<LeaderboardApiData>(
            `/api/contest/${contestId}/leaderboard?page=${currentPage}&limit=${pageSize}`
          ),
          apiClient<ParticipantStatus>(
            `/api/contest/${contestId}/participant-status`
          ),
        ]);

        if (lbRes.data) setLeaderboardData(lbRes.data);
        if (statusRes.data) setStatus(statusRes.data);
      } catch {
        // Silently handle errors
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [contestId, currentPage]);

  const entries = mapLeaderboardApiToEntries(leaderboardData, currentUserId);
  const top3 = entries.slice(0, 3);
  const first = top3[0];
  const second = top3[1];
  const third = top3[2];
  const currentUserEntry = entries.find((e) => e.isCurrentUser) ?? undefined;
  const totalCount = leaderboardData?.totalParticipants ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil((leaderboardData?.totalParticipants ?? 0) / pageSize)
  );

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="flex items-end justify-center gap-4 py-8">
          <Skeleton className="w-32 h-32 rounded-none" />
          <Skeleton className="w-32 h-44 rounded-none" />
          <Skeleton className="w-32 h-24 rounded-none" />
        </div>
        <Skeleton className="h-96 rounded-none" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Subtle background texture */}
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
      </div>

      <div className="container mx-auto p-6 space-y-10">
        {/* Header */}
        <div
          className="space-y-4 animate-in fade-in slide-in-from-top-4"
          style={{ animationDuration: "500ms" }}
        >
          <Link href={`/contests/${contestId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="size-4" />
              Back to Contest
            </Button>
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center size-10 rounded-none bg-primary/10">
              <Trophy className="size-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Contest Results
              </h1>
              {status?.contest?.name && (
                <p className="text-sm text-muted-foreground">
                  {status.contest.name}
                </p>
              )}
            </div>
            {status?.contest?.status && (
              <Badge
                variant="outline"
                className="ml-auto bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20"
              >
                {status.contest.status === "COMPLETED" ? "Finished" : status.contest.status}
              </Badge>
            )}
          </div>
        </div>

        {/* Your Performance Card */}
        {status?.participant && (
          <Card
            className="rounded-none border-primary/10 bg-gradient-to-r from-primary/5 via-transparent to-transparent animate-in fade-in slide-in-from-bottom-4"
            style={{ animationDelay: "100ms", animationFillMode: "both", animationDuration: "500ms" }}
          >
            <CardContent className="p-6">
              <p className="text-sm font-medium text-muted-foreground mb-4">
                Your Performance
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center size-9 rounded-none bg-primary/10 shrink-0">
                    <Target className="size-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums">
                      {formatPoints(status.participant.totalScore)}
                    </p>
                    <p className="text-xs text-muted-foreground">Total Score</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center size-9 rounded-none bg-yellow-500/10 shrink-0">
                    <Trophy className="size-4 text-yellow-600 dark:text-yellow-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums">
                      {status.participant.rank > 0
                        ? `#${status.participant.rank}`
                        : "-"}
                    </p>
                    <p className="text-xs text-muted-foreground">Final Rank</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center size-9 rounded-none bg-green-500/10 shrink-0">
                    <Layers className="size-4 text-green-600 dark:text-green-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums">
                      {status.participant.chaptersCompleted}/
                      {status.participant.totalChapters}
                    </p>
                    <p className="text-xs text-muted-foreground">Chapters</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center size-9 rounded-none bg-blue-500/10 shrink-0">
                    <Users className="size-4 text-blue-600 dark:text-blue-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums">
                      {status.participant.totalParticipants}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Participants
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Podium */}
        {top3.length > 0 && (
          <div
            className="animate-in fade-in"
            style={{ animationDelay: "200ms", animationFillMode: "both", animationDuration: "500ms" }}
          >
            <div className="text-center mb-6">
              <h2 className="text-lg font-semibold text-muted-foreground tracking-wide uppercase text-[0.8rem] letter-spacing-widest">
                Top Performers
              </h2>
            </div>

            <div className="flex items-end justify-center gap-3 sm:gap-5 pb-0">
              {/* 2nd Place - Left */}
              <PodiumPlace
                entry={second}
                rank={2}
                height="8rem"
                delay="400ms"
              />
              {/* 1st Place - Center */}
              <PodiumPlace
                entry={first}
                rank={1}
                height="11rem"
                delay="200ms"
              />
              {/* 3rd Place - Right */}
              <PodiumPlace
                entry={third}
                rank={3}
                height="6.5rem"
                delay="600ms"
              />
            </div>

            {/* Podium base line */}
            <div className="mx-auto max-w-sm sm:max-w-md">
              <div className="h-px bg-border" />
            </div>
          </div>
        )}

        {/* Full Leaderboard */}
        <div
          className="animate-in fade-in slide-in-from-bottom-4"
          style={{ animationDelay: "500ms", animationFillMode: "both", animationDuration: "500ms" }}
        >
          <LeaderboardTable
            entries={entries}
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            currentUserEntry={currentUserEntry}
            onPageChange={setCurrentPage}
            aroundMeMode={false}
          />
        </div>

        {/* Footer nav */}
        <div className="flex justify-center pb-8">
          <Link href="/contests">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="size-4" />
              Back to Contests
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
