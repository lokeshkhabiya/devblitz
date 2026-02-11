"use client";

import { useState, useEffect, useMemo } from "react";
import type { Session } from "@/lib/auth-client";
import { listContests } from "@/api/operations/contest-apis";
import { ContestCard } from "@/components/participant/contest-card";
import { ContestFilters } from "@/components/participant/contest-filters";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import type { Contest } from "@/types/participant";

interface ContestsListProps {
  session: Session;
}

export default function ContestsList({ session }: ContestsListProps) {
  const [filter, setFilter] = useState<"all" | "joined" | "not-joined" | "completed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "name" | "popularity">("date");
  const [contests, setContests] = useState<Contest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // Build status filter based on client-side filter
  const statusFilter = useMemo(() => {
    if (filter === "completed") {
      return "COMPLETED";
    }
    // For "all", "joined", "not-joined" - we want UPCOMING and ACTIVE (default participant filter)
    return "UPCOMING,ACTIVE";
  }, [filter]);

  // Map sortBy to server-side sortBy values
  const serverSortBy = useMemo(() => {
    if (sortBy === "name") return "name";
    if (sortBy === "popularity") return "popularity";
    return "latest"; // "date" maps to "latest"
  }, [sortBy]);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    const fetchContests = async () => {
      // Compute derived values inside the effect to avoid stale closures
      const currentStatusFilter = filter === "completed" ? "COMPLETED" : "UPCOMING,ACTIVE";
      const currentServerSortBy = sortBy === "name" ? "name" : sortBy === "popularity" ? "popularity" : "latest";

      try {
        setIsLoading(true);
        const response = await listContests({
          search: debouncedSearchQuery || undefined,
          status: currentStatusFilter,
          sortBy: currentServerSortBy,
        });

        if (!response.data) {
          throw new Error(response.message || response.error || "Failed to fetch data");
        }
        if (isMounted) {
          setContests(response.data.contests);
          setIsLoading(false);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error("Failed to fetch contests"));
          setIsLoading(false);
        }
      }
    };

    fetchContests();
    intervalId = setInterval(fetchContests, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [debouncedSearchQuery, filter, sortBy]);

  // Apply client-side filters (only for join status, since server handles search/status/sort)
  const filteredContests = useMemo(() => {
    return contests.filter((contest) => {
      // Filter by join status (client-side only)
      if (filter === "joined" && !contest.isJoined) return false;
      if (filter === "not-joined" && contest.isJoined) return false;
      // "completed" filter is handled server-side via statusFilter
      return true;
    });
  }, [contests, filter]);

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
            <Skeleton key={i} className="h-64 rounded-none" />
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
            Showing {filteredContests.length} contest{filteredContests.length !== 1 ? "s" : ""}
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
