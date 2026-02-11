"use client";

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Clock, Users, BookOpen } from "lucide-react";
import { CountdownTimer } from "./countdown-timer";
import type { Contest } from "@/types/participant";
import { hasContestStarted } from "@/lib/participant-utils";

interface JoinContestCardProps {
  contest: Contest;
  onJoin: () => void;
  isJoining: boolean;
}

export function JoinContestCard({ contest, onJoin, isJoining }: JoinContestCardProps) {
  const canJoin = hasContestStarted(contest.startDate);

  return (
    <Card className="rounded-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="size-5" />
          Join Contest
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Countdown Timer (if not started) */}
        {!canJoin && contest.startDate && (
          <div className="p-4 bg-muted/50 rounded-none">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="size-4 text-muted-foreground" />
              <span className="text-sm font-medium">Contest Starts In:</span>
            </div>
            <CountdownTimer startDate={new Date(contest.startDate)} />
          </div>
        )}

        {/* Contest Info */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Chapters</span>
            <span className="font-medium flex items-center gap-1">
              <BookOpen className="size-4" />
              {contest.totalChapters || 0}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Participants</span>
            <span className="font-medium flex items-center gap-1">
              <Users className="size-4" />
              {contest.totalParticipants || 0}
            </span>
          </div>
          {contest.isTimed && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-none">
              <p className="text-xs text-amber-600 dark:text-amber-500">
                This is a timed contest. Your time will start once you join.
              </p>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm">How to participate:</h4>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Click "Join Contest" to start</li>
            <li>Complete chapters sequentially (80% threshold to unlock next)</li>
            <li>Download test files and run tests locally</li>
            <li>Submit results to earn points and climb the leaderboard</li>
          </ol>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          onClick={onJoin}
          disabled={!canJoin || isJoining}
        >
          {isJoining ? "Joining..." : !canJoin ? "Contest Not Started" : "Join Contest"}
        </Button>
      </CardFooter>
    </Card>
  );
}
