"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Contest } from "@/types/participant";
import { getContestStatusColor } from "@/lib/participant-utils";

interface UpcomingContestsCardProps {
  contests: Contest[];
}

export function UpcomingContestsCard({ contests }: UpcomingContestsCardProps) {
  // Only show ACTIVE contests that user hasn't joined
  const availableContests = contests.filter(
    (c) => c.status === "ACTIVE" && !c.isJoined
  );

  if (availableContests.length === 0) {
    return (
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="size-5" />
            Available Contests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No new contests available at the moment
            </p>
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
            <Calendar className="size-5" />
            Available Contests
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
          {availableContests.slice(0, 3).map((contest) => (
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
                    <Badge
                      variant="outline"
                      className={getContestStatusColor(contest.status)}
                    >
                      {contest.status}
                    </Badge>
                  </div>
                  {contest.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
                      {contest.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {contest.totalChapters && (
                      <>
                        <span>{contest.totalChapters} chapters</span>
                        <span>•</span>
                      </>
                    )}
                    {contest.totalParticipants !== undefined && (
                      <span>{contest.totalParticipants} participants</span>
                    )}
                  </div>
                </div>
                <Button size="sm" className="ml-4 flex-shrink-0">
                  Join
                </Button>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
