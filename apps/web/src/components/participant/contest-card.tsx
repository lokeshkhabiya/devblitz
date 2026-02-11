"use client";

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Users, BookOpen, Calendar, CheckCircle } from "lucide-react";
import Link from "next/link";
import type { Contest } from "@/types/participant";
import {
  getContestStatusColor,
  formatAbsoluteTime,
  calculateProgressPercentage,
} from "@/lib/participant-utils";

interface ContestCardProps {
  contest: Contest;
}

export function ContestCard({ contest }: ContestCardProps) {
  const isJoined = contest.isJoined;
  const progress = contest.userProgress
    ? calculateProgressPercentage(
        contest.userProgress.currentChapter - 1,
        contest.totalChapters || 1
      )
    : 0;

  return (
    <Card className="rounded-none hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between mb-2">
          <Badge
            variant="outline"
            className={getContestStatusColor(contest.status)}
          >
            {contest.status}
          </Badge>
          {isJoined && (
            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
              <CheckCircle className="mr-1 size-3" />
              Joined
            </Badge>
          )}
        </div>
        <CardTitle className="line-clamp-2">{contest.name}</CardTitle>
      </CardHeader>

      <CardContent>
        {contest.description && (
          <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
            {contest.description}
          </p>
        )}

        {/* Contest Stats */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="size-4" />
            <span>{contest.totalChapters || 0} chapters</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" />
            <span>{contest.totalParticipants || 0} participants</span>
          </div>
          {contest.startDate && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="size-4" />
              <span>{formatAbsoluteTime(contest.startDate)}</span>
            </div>
          )}
        </div>

        {/* User Progress (if joined) */}
        {isJoined && contest.userProgress && (
          <div className="space-y-2 p-3 bg-muted/50 rounded-none">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Your Progress</span>
              <span className="font-semibold">{progress}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Rank: #{contest.userProgress.rank}</span>
              <span>{contest.userProgress.totalPoints} pts</span>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Link href={`/contests/${contest.id}`} className="w-full">
          <Button className="w-full" variant={isJoined ? "outline" : "default"}>
            {isJoined ? (
              <>
                <Trophy className="mr-2 size-4" />
                View Contest
              </>
            ) : (
              "Join Contest"
            )}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
