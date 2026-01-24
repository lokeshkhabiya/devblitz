"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChapterSidebar } from "@/components/participant/chapter-sidebar";
import { ChapterHeader } from "@/components/participant/chapter-header";
import { ChapterInstructions } from "@/components/participant/chapter-instructions";
import { TestCasesList } from "@/components/participant/test-cases-list";
import { ArrowLeft, Menu, X } from "lucide-react";
import Link from "next/link";
import type { ParticipantStatus, ChapterDetail } from "@/types/participant";

interface ChapterWorkspaceProps {
  contestId: string;
  chapterUuid: string;
  session: Session;
}

const fetcher = async (url: string) => {
  const response = await apiClient(url);
  return response.data;
};

export default function ChapterWorkspace({
  contestId,
  chapterUuid,
  session,
}: ChapterWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch participant status for all chapters
  const { data: statusData } = useSWR<ParticipantStatus>(
    contestId ? [`/api/contest/${contestId}/participant-status`] : null,
    async ([url]) => {
      const response = await apiClient(url);
      // Ensure the data returned matches ParticipantStatus type
      return response.data as ParticipantStatus;
    },
    { refreshInterval: 30000 }
  );


  // Fetch specific chapter details
  const { data: chapterData, error, mutate } = useSWR<ChapterDetail>(
    chapterUuid ? [`/api/contest/${contestId}/chapters/${chapterUuid}`] : null,
    async ([url]) => {
      const response = await apiClient(url);
      return response.data as ChapterDetail;
    },
    { refreshInterval: 30000 }
  );


  const isLoading = !chapterData && !error;
  const chapter = chapterData;
  const status = statusData;

  if (isLoading) {
    return (
      <div className="flex h-screen w-full max-w-full overflow-hidden">
        {/* Sidebar Skeleton */}
        <div className="hidden lg:block w-80 flex-shrink-0 border-r bg-muted/30">
          <div className="p-4 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="flex-1 min-w-0 overflow-auto">
          <div className="container mx-auto p-6 space-y-6">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-red-500 mb-4">
            Failed to load chapter details. Please try again.
          </p>
          <Link href={`/contests/${contestId}`}>
            <Button>Back to Contest</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full max-w-full overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-80 flex-shrink-0 border-r bg-background
          transform transition-transform duration-200 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        <div className="flex items-center justify-between p-4 border-b lg:hidden">
          <h2 className="font-semibold">Chapters</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="size-5" />
          </Button>
        </div>

        <ChapterSidebar
          contestId={contestId}
          currentChapterUuid={chapterUuid}
          chapters={status?.chapters || []}
          participantStats={
            status
              ? {
                  totalScore: status.participant.totalScore,
                  rank: status.participant.rank,
                }
              : undefined
          }
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0 overflow-auto">
        <div className="container mx-auto p-6 space-y-6">
          {/* Mobile Header with Menu Button */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-5" />
            </Button>

            <Link href={`/contests/${contestId}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="mr-2 size-4" />
                Back to Contest
              </Button>
            </Link>
          </div>

          {/* Chapter Header */}
          <ChapterHeader
            chapter={chapter}
            contestId={contestId}
            onTestFileDownloaded={mutate}
          />

          {/* Chapter Instructions */}
          <ChapterInstructions
            expectations={chapter.expectations}
            rules={status?.contest.rulesJson}
            chapterUuid={chapterUuid}
          />

          {/* Test Cases List */}
          <TestCasesList
            chapter={chapter}
            contestId={contestId}
            onTestUnlocked={mutate}
          />
        </div>
      </div>
    </div>
  );
}
