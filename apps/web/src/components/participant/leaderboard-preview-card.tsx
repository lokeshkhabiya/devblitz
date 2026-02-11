"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, ChevronRight, Medal } from "lucide-react";
import Link from "next/link";
import type { LeaderboardEntry } from "@/types/participant";
import { formatPoints } from "@/lib/participant-utils";

interface LeaderboardPreviewCardProps {
  entries: LeaderboardEntry[];
  contestId?: string;
}

export function LeaderboardPreviewCard({
  entries,
  contestId,
}: LeaderboardPreviewCardProps) {
  if (entries.length === 0) {
    return (
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No leaderboard data available yet
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Medal className="size-4 text-yellow-500" />;
    if (rank === 2) return <Medal className="size-4 text-gray-400" />;
    if (rank === 3) return <Medal className="size-4 text-amber-600" />;
    return null;
  };

  return (
    <Card className="rounded-none">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Leaderboard
          </CardTitle>
          {contestId && (
            <Link href={`/leaderboard/${contestId}`}>
              <Button variant="ghost" size="sm">
                View Full
                <ChevronRight className="ml-1 size-4" />
              </Button>
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {entries.slice(0, 5).map((entry) => (
            <div
              key={entry.userId}
              className={`flex items-center justify-between p-3 rounded-none border ${
                entry.isCurrentUser
                  ? "bg-primary/5 border-primary/20"
                  : "border-border"
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted flex-shrink-0">
                  {getRankIcon(entry.rank) || (
                    <span className="text-xs font-semibold">{entry.rank}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm truncate">
                    {entry.userName}
                    {entry.isCurrentUser && (
                      <span className="ml-2 text-xs text-primary">(You)</span>
                    )}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {entry.chaptersCompleted} chapters completed
                  </p>
                </div>
              </div>
              <div className="ml-4 text-right flex-shrink-0">
                <div className="font-semibold text-sm">
                  {formatPoints(entry.totalPoints)} pts
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
