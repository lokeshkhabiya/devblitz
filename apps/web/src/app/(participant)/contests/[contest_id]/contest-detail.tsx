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
import { ArrowLeft, Trophy, Users, BookOpen, Calendar } from "lucide-react";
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

export default function ContestDetail({ contestId, session }: ContestDetailProps) {
  const router = useRouter();
  const [isJoining, setIsJoining] = useState(false);
  const [contest, setContest] = useState<Contest | null>(null);
  const [status, setStatus] = useState<ParticipantStatus | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
    let intervalId: NodeJS.Timeout;

    const loadData = async () => {
      await fetchContest();
    };

    loadData();

    return () => {
      isMounted = false;
      clearInterval(intervalId);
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
        <Skeleton className="h-64 rounded-2xl" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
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
              <p className="text-muted-foreground">{contest.description}</p>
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

        {/* User Progress (if joined) */}
        {isJoined && status && (
          <Card className="rounded-2xl">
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
                key={chapter.id}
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
