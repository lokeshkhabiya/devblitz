"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Users,
  Zap,
  BarChart3,
  Target,
  CheckCircle2,
  XCircle,
  Crown,
  Medal,
  Activity,
} from "lucide-react";

interface LiveStatsData {
  contest: {
    id: string;
    name: string;
    status: string;
    startDate: string | null;
    endDate: string | null;
  };
  liveStats: {
    totalParticipants: number;
    activeParticipants: number;
    totalSubmissions: number;
    averageScore: number;
  };
  chapterStats: Array<{
    name: string;
    order: number;
    totalTests: number;
    completedBy: number;
    completionRate: number;
  }>;
  recentActivity: Array<{
    userId: string;
    userName: string;
    timestamp: string;
    passed: boolean;
    testId: string;
  }>;
  leaderboard: Array<{
    rank: number;
    score: number;
    user: { id: string; name: string; email: string };
  }>;
}

interface LiveContestViewProps {
  contestId: string;
  session: Session;
}

function formatRelativeTime(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffSec = Math.floor((now - then) / 1000);

  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: "success" | "info" | "warning" | "secondary"; label: string }> = {
    ACTIVE: { variant: "success", label: "Active" },
    UPCOMING: { variant: "info", label: "Upcoming" },
    COMPLETED: { variant: "secondary", label: "Completed" },
    DRAFT: { variant: "warning", label: "Draft" },
  };
  const cfg = map[status] || { variant: "secondary" as const, label: status };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

function StatCard({
  icon,
  label,
  value,
  accent,
  pulse,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accent: string;
  pulse?: boolean;
  delay: string;
}) {
  return (
    <Card
      className="relative overflow-hidden border-border/50 bg-card/80 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2"
      style={{ animationDelay: delay, animationFillMode: "both", animationDuration: "400ms" }}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {label}
            </p>
            <p className="text-3xl font-bold tabular-nums font-[family-name:var(--font-geist-mono)] tracking-tight">
              {value}
            </p>
          </div>
          <div className={`flex items-center justify-center size-10 rounded-none ${accent}`}>
            {icon}
            {pulse && (
              <span className="absolute top-3 right-3 flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ChapterProgressBar({
  name,
  order,
  completionRate,
  completedBy,
  totalParticipants,
  delay,
}: {
  name: string;
  order: number;
  completionRate: number;
  completedBy: number;
  totalParticipants: number;
  delay: string;
}) {
  return (
    <div
      className="space-y-1.5 animate-in fade-in slide-in-from-left-2"
      style={{ animationDelay: delay, animationFillMode: "both", animationDuration: "400ms" }}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-foreground font-medium truncate mr-4">
          <span className="text-muted-foreground font-[family-name:var(--font-geist-mono)] mr-1.5">
            {String(order).padStart(2, "0")}
          </span>
          {name}
        </span>
        <span className="text-muted-foreground font-[family-name:var(--font-geist-mono)] tabular-nums shrink-0">
          {completedBy}/{totalParticipants}
          <span className="ml-2 text-foreground font-semibold">{completionRate}%</span>
        </span>
      </div>
      <div className="h-1.5 w-full bg-muted overflow-hidden rounded-none">
        <div
          className="h-full bg-emerald-500/80 transition-all duration-700 ease-out rounded-none"
          style={{ width: `${completionRate}%` }}
        />
      </div>
    </div>
  );
}

export default function LiveContestView({
  contestId,
}: LiveContestViewProps) {
  const [data, setData] = useState<LiveStatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const activityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchLiveStats = async () => {
      try {
        const response = await apiClient<LiveStatsData>(
          `/api/contest/${contestId}/live-stats`
        );
        if (response.data && isMounted) {
          setData(response.data);
          setLastUpdated(new Date());
          setIsLoading(false);
        }
      } catch {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 10_000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [contestId]);

  useEffect(() => {
    if (activityRef.current) {
      activityRef.current.scrollTop = 0;
    }
  }, [data?.recentActivity]);

  if (isLoading) {
    return (
      <div className="container mx-auto 8xl p-6 space-y-6">
        <Skeleton className="h-10 w-80" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto max-w-8xl p-6">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            Failed to load live stats. The contest may not exist or you may not have access.
          </p>
          <Link href="/org/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { contest, liveStats, chapterStats, recentActivity, leaderboard } = data;

  return (
    <div className="min-h-screen bg-background">
      {/* Subtle scan-line texture */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-emerald-500/[0.03] via-transparent to-transparent" />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, currentColor 2px, currentColor 3px)",
          }}
        />
      </div>

      <div className="container mx-auto max-w-8xl px-4 py-6 space-y-6">
        {/* Header */}
        <div
          className="flex flex-col sm:flex-row sm:items-center gap-4 animate-in fade-in slide-in-from-top-2"
          style={{ animationDuration: "400ms" }}
        >
          <Link href="/org/dashboard">
            <Button variant="ghost" size="sm" className="gap-2 -ml-2">
              <ArrowLeft className="size-4" />
              Dashboard
            </Button>
          </Link>

          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight truncate">
                  {contest.name}
                </h1>
                <StatusBadge status={contest.status} />
                {/* LIVE beacon */}
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-500/10 border border-red-500/20">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-red-500" />
                  </span>
                  <span className="text-[0.65rem] font-bold uppercase tracking-[0.15em] text-red-500">
                    Live
                  </span>
                </div>
              </div>
              {lastUpdated && (
                <p className="text-[0.65rem] text-muted-foreground font-[family-name:var(--font-geist-mono)] mt-0.5">
                  Last sync: {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            icon={<Users className="size-4 text-blue-400" />}
            label="Total Participants"
            value={liveStats.totalParticipants}
            accent="bg-blue-500/10"
            delay="50ms"
          />
          <StatCard
            icon={<Zap className="size-4 text-emerald-400" />}
            label="Active Now"
            value={liveStats.activeParticipants}
            accent="bg-emerald-500/10"
            pulse={liveStats.activeParticipants > 0}
            delay="100ms"
          />
          <StatCard
            icon={<BarChart3 className="size-4 text-amber-400" />}
            label="Total Submissions"
            value={liveStats.totalSubmissions}
            accent="bg-amber-500/10"
            delay="150ms"
          />
          <StatCard
            icon={<Target className="size-4 text-violet-400" />}
            label="Avg Score"
            value={liveStats.averageScore}
            accent="bg-violet-500/10"
            delay="200ms"
          />
        </div>

        {/* Chapter Progress */}
        {chapterStats.length > 0 && (
          <Card
            className="border-border/50 bg-card/80 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: "250ms", animationFillMode: "both", animationDuration: "400ms" }}
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="size-3.5 text-muted-foreground" />
                <h2 className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Chapter Progress
                </h2>
              </div>
              <div className="space-y-3">
                {chapterStats.map((ch, i) => (
                  <ChapterProgressBar
                    key={ch.order}
                    name={ch.name}
                    order={ch.order}
                    completionRate={ch.completionRate}
                    completedBy={ch.completedBy}
                    totalParticipants={liveStats.totalParticipants}
                    delay={`${300 + i * 60}ms`}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Two-column: Activity Feed + Mini Leaderboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Live Activity Feed */}
          <Card
            className="border-border/50 bg-card/80 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: "400ms", animationFillMode: "both", animationDuration: "400ms" }}
          >
            <CardContent className="p-5 flex flex-col" style={{ height: "24rem" }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </div>
                <h2 className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Live Activity
                </h2>
                <span className="ml-auto text-[0.65rem] text-muted-foreground font-[family-name:var(--font-geist-mono)] tabular-nums">
                  {recentActivity.length} events
                </span>
              </div>

              <div
                ref={activityRef}
                className="flex-1 overflow-y-auto space-y-0 -mx-1 px-1 scrollbar-thin"
              >
                {recentActivity.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                    No activity yet
                  </div>
                ) : (
                  recentActivity.map((event, i) => (
                    <div
                      key={`${event.userId}-${event.testId}-${event.timestamp}`}
                      className="flex items-center gap-3 py-2.5 border-b border-border/30 last:border-b-0 animate-in fade-in slide-in-from-top-1"
                      style={{
                        animationDelay: `${i * 30}ms`,
                        animationFillMode: "both",
                        animationDuration: "300ms",
                      }}
                    >
                      {event.passed ? (
                        <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="size-3.5 text-red-400 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium truncate block">
                          {event.userName}
                        </span>
                      </div>
                      <Badge
                        variant={event.passed ? "success" : "destructive"}
                        className="text-[0.6rem] px-1.5 py-0"
                      >
                        {event.passed ? "PASS" : "FAIL"}
                      </Badge>
                      <span className="text-[0.6rem] text-muted-foreground font-[family-name:var(--font-geist-mono)] tabular-nums shrink-0">
                        {formatRelativeTime(event.timestamp)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Mini Leaderboard */}
          <Card
            className="border-border/50 bg-card/80 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: "450ms", animationFillMode: "both", animationDuration: "400ms" }}
          >
            <CardContent className="p-5 flex flex-col" style={{ height: "24rem" }}>
              <div className="flex items-center gap-2 mb-3">
                <Crown className="size-3.5 text-amber-500" />
                <h2 className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Top 10 Leaderboard
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto -mx-1 px-1">
                {leaderboard.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                    No scores yet
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/30 hover:bg-transparent">
                        <TableHead className="w-12 text-[0.65rem] uppercase tracking-wider">
                          #
                        </TableHead>
                        <TableHead className="text-[0.65rem] uppercase tracking-wider">
                          Participant
                        </TableHead>
                        <TableHead className="text-right text-[0.65rem] uppercase tracking-wider">
                          Score
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaderboard.map((entry, i) => {
                        const rankIcon =
                          entry.rank === 1 ? (
                            <Crown className="size-3.5 text-yellow-500" />
                          ) : entry.rank === 2 ? (
                            <Medal className="size-3.5 text-slate-400" />
                          ) : entry.rank === 3 ? (
                            <Medal className="size-3.5 text-amber-600" />
                          ) : null;

                        const rankColor =
                          entry.rank === 1
                            ? "text-yellow-500 font-bold"
                            : entry.rank === 2
                              ? "text-slate-400 font-bold"
                              : entry.rank === 3
                                ? "text-amber-600 font-bold"
                                : "text-muted-foreground";

                        return (
                          <TableRow
                            key={entry.user.id}
                            className="border-border/20 hover:bg-muted/30 animate-in fade-in"
                            style={{
                              animationDelay: `${500 + i * 40}ms`,
                              animationFillMode: "both",
                              animationDuration: "300ms",
                            }}
                          >
                            <TableCell className="py-2.5">
                              <div className="flex items-center gap-1.5">
                                {rankIcon || (
                                  <span
                                    className={`text-xs font-[family-name:var(--font-geist-mono)] tabular-nums ${rankColor}`}
                                  >
                                    {entry.rank}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-2.5">
                              <span className="text-xs font-medium truncate block max-w-[180px]">
                                {entry.user.name}
                              </span>
                            </TableCell>
                            <TableCell className="py-2.5 text-right">
                              <span className="text-xs font-[family-name:var(--font-geist-mono)] tabular-nums font-semibold">
                                {entry.score}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="flex justify-center pb-6">
          <Link href="/org/dashboard">
            <Button variant="outline" size="sm" className="gap-2">
              <ArrowLeft className="size-3.5" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
