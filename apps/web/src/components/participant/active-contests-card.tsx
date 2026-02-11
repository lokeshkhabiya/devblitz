"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Contest } from "@/types/participant";
import { calculateProgressPercentage } from "@/lib/participant-utils";

interface ActiveContestsCardProps {
  contests: Contest[];
}

export function ActiveContestsCard({ contests }: ActiveContestsCardProps) {
  if (contests.length === 0) {
    return (
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Active Contests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              You haven't joined any contests yet
            </p>
            <Link href="/contests">
              <Button>Browse Contests</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-none">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Active Contests
          </CardTitle>
          <Link href="/contests">
            <Button variant="ghost" size="sm">
              View All
              <ChevronRight className="ml-1 size-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {contests.slice(0, 3).map((contest) => {
            const progress = contest.userProgress
              ? calculateProgressPercentage(
                  contest.userProgress.currentChapter - 1,
                  contest.totalChapters || 1
                )
              : 0;

            return (
              <Link
                key={contest.id}
                href={`/contests/${contest.id}`}
                className="block"
              >
                <div className="flex items-center justify-between p-4 border rounded-none hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm truncate">
                        {contest.name}
                      </h3>
                      <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                        Active
                      </Badge>
                    </div>
                    {contest.userProgress && (
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>Rank: #{contest.userProgress.rank}</span>
                        <span>•</span>
                        <span>{contest.userProgress.totalPoints} pts</span>
                        <span>•</span>
                        <span>
                          {contest.userProgress.currentChapter}/{contest.totalChapters} chapters
                        </span>
                      </div>
                    )}
                    <div className="mt-2 w-full bg-muted rounded-full h-1.5">
                      <div
                        className="bg-primary h-1.5 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <ChevronRight className="ml-4 size-5 text-muted-foreground flex-shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
