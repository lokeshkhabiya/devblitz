"use client";

import { useState, useEffect } from "react";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaderboardTable } from "@/components/participant/leaderboard-table";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import type { LeaderboardResponse } from "@/types/participant";

interface LeaderboardViewProps {
  contestId: string;
  session: Session;
}

export default function LeaderboardView({
  contestId,
  session,
}: LeaderboardViewProps) {
  const [page, setPage] = useState(1);
  const [aroundMeMode, setAroundMeMode] = useState(false);
  const pageSize = 50;
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    const fetchLeaderboard = async () => {
      setIsLoading(true);
      try {
        let url = `/api/contest/${contestId}/leaderboard`;
        if (aroundMeMode) {
          url += "?around_me=true";
        } else {
          url += `?page=${page}&limit=${pageSize}`;
        }

        const response = await apiClient<LeaderboardResponse>(url);
        if (!response.data) {
          throw new Error(response.message || response.error || "Failed to fetch data");
        }
        if (isMounted) {
          setData(response.data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error("Failed to fetch leaderboard"));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchLeaderboard();
    intervalId = setInterval(fetchLeaderboard, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [contestId, page, aroundMeMode, pageSize]);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      let url = `/api/contest/${contestId}/leaderboard`;
      if (aroundMeMode) {
        url += "?around_me=true";
      } else {
        url += `?page=${page}&limit=${pageSize}`;
      }

      const response = await apiClient<LeaderboardResponse>(url);
      if (!response.data) {
        throw new Error(response.message || response.error || "Failed to fetch data");
      }
      setData(response.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch leaderboard"));
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-96 rounded-none" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-red-500 mb-4">
            Failed to load leaderboard. Please try again.
          </p>
          <Link href={`/contests/${contestId}`}>
            <Button>Back to Contest</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/contests/${contestId}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 size-4" />
              Back to Contest
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-2 size-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            variant={aroundMeMode ? "default" : "outline"}
            size="sm"
            onClick={() => setAroundMeMode(!aroundMeMode)}
          >
            {aroundMeMode ? "View All" : "Around Me"}
          </Button>
        </div>
      </div>

      {/* Leaderboard Table */}
      <LeaderboardTable
        entries={data.entries}
        currentPage={page}
        totalPages={data.totalPages}
        totalCount={data.totalCount}
        currentUserEntry={data.currentUserEntry}
        onPageChange={setPage}
        aroundMeMode={aroundMeMode}
      />
    </div>
  );
}
