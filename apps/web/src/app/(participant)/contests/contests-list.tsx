"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { ContestCard } from "@/components/participant/contest-card";
import { ContestFilters } from "@/components/participant/contest-filters";
import { Skeleton } from "@/components/ui/skeleton";
import type { Contest } from "@/types/participant";

interface ContestsListProps {
  session: Session;
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const response = await apiClient<T>(url);
  if (!response.data) {
    throw new Error(response.message || response.error || "Failed to fetch data");
  }
  return response.data;
};

export default function ContestsList({ session }: ContestsListProps) {
  const [filter, setFilter] = useState<"all" | "joined" | "not-joined" | "completed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "name" | "popularity">("date");

  const { data, error, isLoading } = useSWR<{ contests: Contest[] }>(
    "/api/contest/list",
    fetcher<{ contests: Contest[] }>,
    { refreshInterval: 30000 }
  );

  const contests = data?.contests || [];

  // Apply filters
  const filteredContests = contests
    .filter((contest) => {
      // Filter by join status
      if (filter === "joined" && !contest.isJoined) return false;
      if (filter === "not-joined" && contest.isJoined) return false;
      if (filter === "completed" && contest.status !== "COMPLETED") return false;

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          contest.name.toLowerCase().includes(query) ||
          contest.description?.toLowerCase().includes(query)
        );
      }

      return true;
    })
    .sort((a, b) => {
      // Sort by selected criteria
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "popularity") {
        return (b.totalParticipants || 0) - (a.totalParticipants || 0);
      }
      // Default: sort by date (newest first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Contests</h1>
        <p className="text-muted-foreground">
          Browse and join available contests
        </p>
      </div>

      {/* Filters */}
      <ContestFilters
        filter={filter}
        searchQuery={searchQuery}
        sortBy={sortBy}
        onFilterChange={setFilter}
        onSearchChange={setSearchQuery}
        onSortChange={setSortBy}
      />

      {/* Loading State */}
      {isLoading && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-red-500 mb-4">
            Failed to load contests. Please try again.
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredContests.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            {searchQuery
              ? "No contests found matching your search."
              : "No contests available at the moment."}
          </p>
        </div>
      )}

      {/* Contests Grid */}
      {!isLoading && !error && filteredContests.length > 0 && (
        <>
          <div className="text-sm text-muted-foreground">
            Showing {filteredContests.length} of {contests.length} contests
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredContests.map((contest) => (
              <ContestCard key={contest.id} contest={contest} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
