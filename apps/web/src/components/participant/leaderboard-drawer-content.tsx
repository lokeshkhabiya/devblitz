"use client";

import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api-client";
import {
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, X } from "lucide-react";
import { formatPoints } from "@/lib/participant-utils";
import { cn } from "@/lib/utils";

/** Contest leaderboard API response shape (from server getLeaderboard) */
interface ContestLeaderboardEntry {
  rank: number;
  score: number;
  user: { id: string; name: string | null; email: string | null } | null;
}

interface ContestLeaderboardResponse {
  leaderboard: ContestLeaderboardEntry[];
  totalParticipants: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface LeaderboardDrawerContentProps {
  contestId: string;
  currentUserId?: string | null;
}

function RankDisplay({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex items-center gap-1.5">
        <Medal className="size-4 text-yellow-500 shrink-0" />
        <span className="font-bold text-yellow-600 dark:text-yellow-500 text-sm">
          1st
        </span>
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="flex items-center gap-1.5">
        <Medal className="size-4 text-gray-400 shrink-0" />
        <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">
          2nd
        </span>
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="flex items-center gap-1.5">
        <Medal className="size-4 text-amber-600 shrink-0" />
        <span className="font-bold text-amber-700 dark:text-amber-600 text-sm">
          3rd
        </span>
      </div>
    );
  }
  return (
    <span className="font-semibold text-sm tabular-nums">#{rank}</span>
  );
}

export function LeaderboardDrawerContent({
  contestId,
  currentUserId,
}: LeaderboardDrawerContentProps) {
  const [data, setData] = useState<ContestLeaderboardResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchLeaderboard = async () => {
      try {
        const response = await apiClient<ContestLeaderboardResponse>(
          `/api/contest/${contestId}/leaderboard`,
          { params: { limit: 50, offset: 0 } }
        );
        if (response.data && isMounted) {
          setData(response.data);
          setError(null);
        } else {
          throw new Error(response.message ?? "Failed to load leaderboard");
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error("Failed to load leaderboard"));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchLeaderboard();
    return () => {
      isMounted = false;
    };
  }, [contestId]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <DrawerHeader className="flex-shrink-0 border-b border-border pb-3">
        <div className="flex items-center justify-between gap-2 pr-8">
          <DrawerTitle className="flex items-center gap-2 text-base">
            <Trophy className="size-5 text-primary" />
            Leaderboard
          </DrawerTitle>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" className="absolute right-2 top-2">
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </Button>
          </DrawerClose>
        </div>
        {!isLoading && data && (
          <p className="text-xs text-muted-foreground">
            {data.totalParticipants} participant{data.totalParticipants !== 1 ? "s" : ""}
          </p>
        )}
      </DrawerHeader>

      <div className="flex-1 min-h-0 overflow-auto p-4 pt-2">
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-none" />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <div className="rounded-none border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            {error.message}
          </div>
        )}

        {!isLoading && data && data.leaderboard.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No participants yet. Submit a chapter to appear here.
          </p>
        )}

        {!isLoading && data && data.leaderboard.length > 0 && (
          <ul className="space-y-1.5" role="list">
            {data.leaderboard.map((entry) => {
              const isCurrentUser =
                currentUserId && entry.user?.id === currentUserId;
              return (
                <li
                  key={entry.user?.id ?? entry.rank}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-none px-3 py-2.5 transition-colors",
                    isCurrentUser
                      ? "bg-primary/15 border border-primary/30"
                      : "hover:bg-muted/60"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 flex-shrink-0 flex justify-center">
                      <RankDisplay rank={entry.rank} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "font-medium text-sm truncate md:overflow-visible md:whitespace-normal md:break-words",
                          isCurrentUser && "text-primary"
                        )}
                      >
                        {entry.user?.name ?? entry.user?.email ?? "Unknown"}
                        {isCurrentUser && (
                          <span className="ml-1 text-primary">(You)</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span className="font-semibold text-sm tabular-nums">
                      {formatPoints(entry.score)}
                    </span>
                    <span className="text-xs text-muted-foreground ml-0.5">
                      pts
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
