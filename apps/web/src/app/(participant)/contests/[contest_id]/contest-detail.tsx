"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { JoinContestCard } from "@/components/participant/join-contest-card";
import { RulesPreview } from "@/components/participant/rules-preview";
import { ParticipantChapterCard } from "@/components/participant/participant-chapter-card";
import { ArrowLeft, Trophy, Users, BookOpen, Calendar, Terminal, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import type { Contest, ParticipantStatus } from "@/types/participant";
import {
  getContestStatusColor,
  formatAbsoluteTime,
  calculateProgressPercentage,
  hasContestStarted,
} from "@/lib/participant-utils";

interface ContestDetailProps {
  contestId: string;
  session: Session;
}

function renderInlineText(text: string) {
  const parts: (string | JSX.Element)[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(<strong key={match.index}>{match[1]}</strong>);
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
}

function ContestDescription({ markdown }: { markdown: string }) {
  if (!markdown) return null;

  const blocks = markdown
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <>
      {blocks.map((block, i) => {
        const lines = block
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

        const isListBlock =
          lines.length > 0 && lines.every((line) => line.startsWith("- "));

        if (isListBlock) {
          return (
            <ol key={i} className="list-decimal list-inside space-y-1 pl-4">
              {lines.map((line, j) => (
                <li key={j}>{renderInlineText(line.replace(/^-+\s*/, ""))}</li>
              ))}
            </ol>
          );
        }

        return <p key={i}>{renderInlineText(lines.join(" "))}</p>;
      })}
    </>
  );
}

export default function ContestDetail({ contestId, session }: ContestDetailProps) {
  const router = useRouter();
  const [isJoining, setIsJoining] = useState(false);
  const [contest, setContest] = useState<Contest | null>(null);
  const [status, setStatus] = useState<ParticipantStatus | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const copyToClipboard = (command: string, label: string) => {
    navigator.clipboard.writeText(command);
    setCopiedCommand(label);
    toast.success("Command copied to clipboard!");
    setTimeout(() => setCopiedCommand(null), 2000);
  };

  const fetchContest = async () => {
    try {
      const response = await apiClient<Contest>(`/api/contest/${contestId}`);
      if (!response.data) {
        throw new Error(response.message || response.error || "Failed to fetch data");
      }
      setContest(response.data);
      setError(null);
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch contest"));
      setIsLoading(false);
    }
  };

  const fetchStatus = async () => {
    if (!contest?.isJoined) return;
    try {
      const response = await apiClient<ParticipantStatus>(
        `/api/contest/${contestId}/participant-status`
      );
      if (response.data) {
        setStatus(response.data);
      }
    } catch (err) {
      // Silently fail for status fetch
    }
  };

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout | undefined;

    const loadData = async () => {
      await fetchContest();
    };

    loadData();

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [contestId]);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    if (contest?.isJoined) {
      const loadStatus = async () => {
        if (!contest?.isJoined) return;
        try {
          const response = await apiClient<ParticipantStatus>(
            `/api/contest/${contestId}/participant-status`
          );
          if (response.data && isMounted) {
            setStatus(response.data);
          }
        } catch (err) {
          // Silently fail for status fetch
        }
      };
      loadStatus();
      intervalId = setInterval(loadStatus, 30000);
    }

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [contest?.isJoined, contestId]);

  const isJoined = contest?.isJoined;

  const handleJoinContest = async () => {
    if (!contest) return;

    // Check if contest has started
    if (!hasContestStarted(contest.startDate)) {
      toast.error("Contest has not started yet");
      return;
    }

    setIsJoining(true);
    try {
      const response = await apiClient(`/api/contest/${contestId}/join`, {
        method: "POST",
      });

      if (response.success) {
        toast.success("Successfully joined the contest!");
        // Refresh contest data
        await fetchContest();
        // Redirect to first chapter
        if (status?.chapters?.[0]?.uuid) {
          router.push(`/contests/${contestId}/chapter/${status.chapters[0].uuid}` as any);
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to join contest");
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-64 rounded-none" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-none" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !contest) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-red-500 mb-4">
            Failed to load contest details. Please try again.
          </p>
          <Link href="/contests">
            <Button>Back to Contests</Button>
          </Link>
        </div>
      </div>
    );
  }

  const progress = status
    ? calculateProgressPercentage(
        status.participant.chaptersCompleted,
        status.participant.totalChapters
      )
    : 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Back Button */}
      <Link href="/contests">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 size-4" />
          Back to Contests
        </Button>
      </Link>

      {/* Contest Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className={getContestStatusColor(contest.status)}>
                {contest.status}
              </Badge>
              {isJoined && (
                <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
                  Joined
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold mb-2">{contest.name}</h1>
            {contest.description && (
              <div className="text-muted-foreground space-y-2">
                <ContestDescription markdown={contest.description} />
              </div>
            )}
          </div>
        </div>

        {/* Contest Stats */}
        <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4" />
            <span>{contest.totalChapters || 0} chapters</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="size-4" />
            <span>{contest.totalParticipants || 0} participants</span>
          </div>
          {contest.startDate && (
            <div className="flex items-center gap-2">
              <Calendar className="size-4" />
              <span>Started: {formatAbsoluteTime(contest.startDate)}</span>
            </div>
          )}
        </div>

        {/* CLI: Commands to start the contest */}
        <Card className="rounded-none border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="size-5" />
              Get started with CLI
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground mb-3">
              Run these commands in order to start this contest locally:
            </p>
            {[
              {
                label: "login",
                description: "Authenticate with DevBlitz",
                command: "devblitz login",
              },
              {
                label: "init",
                description: "Join this contest and set up your workspace",
                command: `devblitz init ${contestId}`,
              },
            ].map((cmd) => (
              <div
                key={cmd.label}
                className="p-3 rounded-none border border-border bg-white text-zinc-800 dark:border-0 dark:bg-black/90 dark:text-zinc-300"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-xs text-zinc-500 dark:text-gray-400">
                    # {cmd.description}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-zinc-500 hover:text-zinc-900 dark:text-gray-400 dark:hover:text-white"
                    onClick={() => copyToClipboard(cmd.command, cmd.label)}
                  >
                    {copiedCommand === cmd.label ? (
                      <Check className="size-3" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </Button>
                </div>
                <code className="text-sm font-mono text-green-700 dark:text-green-400">
                  {cmd.command}
                </code>
              </div>
            ))}
            <p className="text-xs text-muted-foreground mt-2">
              Then open a chapter and run <code className="font-mono text-green-700 dark:text-green-400">devblitz run &lt;chapter-uuid&gt;</code> to attempt it.
            </p>
          </CardContent>
        </Card>

        {/* User Progress (if joined) */}
        {isJoined && status && (
          <Card className="rounded-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="size-5" />
                Your Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4 mb-4">
                <div>
                  <div className="text-2xl font-bold">{status.participant.totalScore}</div>
                  <div className="text-xs text-muted-foreground">Total Points</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">#{status.participant.rank}</div>
                  <div className="text-xs text-muted-foreground">Your Rank</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {status.participant.chaptersCompleted}/{status.participant.totalChapters}
                  </div>
                  <div className="text-xs text-muted-foreground">Chapters Completed</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{progress}%</div>
                  <div className="text-xs text-muted-foreground">Overall Progress</div>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Pre-Join State: Join Card + Rules */}
      {!isJoined && (
        <div className="grid gap-6 md:grid-cols-2">
          <JoinContestCard
            contest={contest}
            onJoin={handleJoinContest}
            isJoining={isJoining}
          />
          <RulesPreview rules={contest.rulesJson} />
        </div>
      )}

      {/* Post-Join State: Chapters List */}
      {isJoined && status && (
        <div>
          <h2 className="text-2xl font-bold mb-4">Chapters</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {status?.chapters?.map((chapter) => (
              <ParticipantChapterCard
                key={chapter.uuid}
                chapter={chapter}
                contestId={contestId}
                isLocked={!chapter.isUnlocked}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
