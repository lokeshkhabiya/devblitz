"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SubmissionHistoryCard } from "@/components/participant/submission-history-card";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowLeft, Filter, Search } from "lucide-react";
import Link from "next/link";
import type { RecentSubmission } from "@/types/participant";

interface SubmissionsHistoryProps {
  session: Session;
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const response = await apiClient<T>(url);
  if (!response.data) {
    throw new Error(response.message || response.error || "Failed to fetch data");
  }
  return response.data;
};

export default function SubmissionsHistory({ session }: SubmissionsHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBy, setFilterBy] = useState<"all" | "contest" | "chapter">("all");

  // Fetch submissions
  const { data, error, isLoading } = useSWR<{ submissions: RecentSubmission[] }>(
    "/api/participant/submissions",
    fetcher<{ submissions: RecentSubmission[] }>
  );

  const submissions = data?.submissions || [];

  // Apply filters
  const filteredSubmissions = submissions.filter((submission) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        submission.contestName.toLowerCase().includes(query) ||
        submission.chapterName.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Group submissions
  const groupedSubmissions = filteredSubmissions.reduce((acc, submission) => {
    const key =
      filterBy === "contest"
        ? submission.contestName
        : filterBy === "chapter"
        ? `${submission.contestName} - ${submission.chapterName}`
        : "All Submissions";

    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(submission);
    return acc;
  }, {} as Record<string, RecentSubmission[]>);

  const filterLabels = {
    all: "All Submissions",
    contest: "Group by Contest",
    chapter: "Group by Chapter",
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 size-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>

      <div>
        <h1 className="text-3xl font-bold">Submission History</h1>
        <p className="text-muted-foreground">
          Track all your submissions and progress
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by contest or chapter..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" className="w-full sm:w-auto">
              <Filter className="mr-2 size-4" />
              {filterLabels[filterBy]}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(filterLabels) as Array<keyof typeof filterLabels>).map((key) => (
              <DropdownMenuItem
                key={key}
                onClick={() => setFilterBy(key)}
                className={filterBy === key ? "bg-muted" : ""}
              >
                {filterLabels[key]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-red-500 mb-4">
            Failed to load submissions. Please try again.
          </p>
        </div>
      )}

      {/* Empty State */}
      {!error && filteredSubmissions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            {searchQuery
              ? "No submissions found matching your search."
              : "No submissions yet. Start solving challenges!"}
          </p>
          <Link href="/contests">
            <Button>Browse Contests</Button>
          </Link>
        </div>
      )}

      {/* Submissions */}
      {!error && filteredSubmissions.length > 0 && (
        <div className="space-y-6">
          {Object.entries(groupedSubmissions).map(([groupName, groupSubmissions]) => (
            <SubmissionHistoryCard
              key={groupName}
              title={groupName}
              submissions={groupSubmissions}
            />
          ))}
        </div>
      )}
    </div>
  );
}
