"use client";

import { useState, useEffect } from "react";
import type { Session } from "@/lib/auth-client";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChapterSidebar } from "@/components/participant/chapter-sidebar";
import { ChapterHeader } from "@/components/participant/chapter-header";
import { ChapterInstructions } from "@/components/participant/chapter-instructions";
import { TestCasesList } from "@/components/participant/test-cases-list";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ArrowLeft, Menu, X } from "lucide-react";
import Link from "next/link";
import type { ParticipantStatus, ChapterDetail } from "@/types/participant";
import { ContestEndTimer } from "@/components/participant/contest-end-timer";

interface ChapterWorkspaceProps {
  contestId: string;
  chapterUuid: string;
  session: Session;
}

export default function ChapterWorkspace({
  contestId,
  chapterUuid,
  session,
}: ChapterWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [status, setStatus] = useState<ParticipantStatus | null>(null);
  const [chapter, setChapter] = useState<ChapterDetail | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    if (contestId) {
      const loadStatus = async () => {
        try {
          const response = await apiClient<ParticipantStatus>(
            `/api/contest/${contestId}/participant-status`
          );
          if (response.data && isMounted) {
            setStatus(response.data);
          }
        } catch (err) {
          // Silently fail for status fetch
        }
      };
      loadStatus();
      intervalId = setInterval(loadStatus, 30000);
    }

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [contestId]);

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timeout;

    if (chapterUuid) {
      const loadChapter = async () => {
        try {
          const response = await apiClient<ChapterDetail>(
            `/api/contest/${contestId}/chapters/${chapterUuid}`
          );
          if (response.data && isMounted) {
            setChapter(response.data);
            setError(null);
            setIsLoading(false);
          } else if (isMounted) {
            throw new Error(response.message || "Failed to fetch chapter");
          }
        } catch (err) {
          if (isMounted) {
            setError(err instanceof Error ? err : new Error("Failed to fetch chapter"));
            setIsLoading(false);
          }
        }
      };
      loadChapter();
      intervalId = setInterval(loadChapter, 30000);
    }

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [chapterUuid, contestId]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full max-w-full overflow-hidden">
        {/* Sidebar Skeleton */}
        <div className="hidden lg:block w-80 flex-shrink-0 border-r border-border bg-muted/30">
          <div className="p-4 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full rounded-none" />
            <Skeleton className="h-32 w-full rounded-none" />
            <Skeleton className="h-32 w-full rounded-none" />
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Header Skeleton */}
          <div className="p-4 border-b border-border">
            <Skeleton className="h-10 w-32" />
          </div>

          {/* Resizable Content Skeleton */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-auto">
              <div className="container mx-auto p-6 space-y-6">
                <Skeleton className="h-40 rounded-none" />
                <Skeleton className="h-64 rounded-none" />
              </div>
            </div>
            <div className="h-px bg-border" />
            <div className="flex-1 overflow-auto">
              <div className="container mx-auto p-6">
                <Skeleton className="h-96 rounded-none" />
              </div>
            </div>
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

  const mainContent = (
    <div className="flex flex-col h-full min-w-0">
      {/* Desktop header inside main panel */}
      <div className="hidden lg:flex items-center gap-4 p-4 border-b border-border bg-background flex-shrink-0">
        <Link href={`/contests/${contestId}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 size-4" />
            Back to Contest
          </Button>
        </Link>
        <div className="flex-1" />
        {status?.contest?.endDate && (
          <ContestEndTimer
            endDate={status.contest.endDate}
            contestId={contestId}
          />
        )}
      </div>

      {/* Single scrollable column: instructions on top, test cases below (no vertical resize) */}
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="container mx-auto p-6 space-y-6">
          <ChapterHeader
            chapter={chapter}
            contestId={contestId}
            rulesJson={chapter?.contest?.rulesJson ?? status?.contest.rulesJson}
          />
          <ChapterInstructions
            expectations={chapter.expectations}
            rules={chapter?.contest?.rulesJson ?? status?.contest.rulesJson}
            chapterUuid={chapterUuid}
          />
          <TestCasesList
            chapter={chapter}
            contestId={contestId}
            onTestUnlocked={async () => {
              try {
                const response = await apiClient<ChapterDetail>(
                  `/api/contest/${contestId}/chapters/${chapterUuid}`
                );
                if (response.data) setChapter(response.data);
              } catch {
                // Silently fail
              }
            }}
          />
        </div>
      </div>
    </div>
  );

  const sidebarContent = (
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
      currentUserId={session?.user?.id}
    />
  );

  return (
    <div className="flex h-screen w-full max-w-full overflow-hidden flex-col">
      {/* Mobile Header */}
      <div className="flex items-center gap-4 p-4 border-b border-border bg-background flex-shrink-0 lg:hidden">
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
          <Menu className="size-5" />
        </Button>
        <Link href={`/contests/${contestId}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 size-4" />
            Back to Contest
          </Button>
        </Link>
        <div className="flex-1" />
        {status?.contest?.endDate && (
          <ContestEndTimer
            endDate={status.contest.endDate}
            contestId={contestId}
          />
        )}
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar (drawer) */}
      <div
        className={`
          fixed lg:hidden inset-y-0 left-0 z-50 w-80 flex-shrink-0 border-r border-border bg-background
          transform transition-transform duration-200 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
        style={{ top: "57px" }}
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-semibold">Chapters</h2>
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
            <X className="size-5" />
          </Button>
        </div>
        {sidebarContent}
      </div>

      {/* Mobile: main content only (no resize) */}
      <div className="flex-1 min-w-0 flex flex-col lg:hidden">{mainContent}</div>

      {/* Desktop: resizable split between sidebar and main (handle between left and right) */}
      <ResizablePanelGroup
        orientation="horizontal"
        className="flex-1 min-h-0 hidden lg:flex"
        autoSave="chapter-workspace-sidebar"
      >
        <ResizablePanel defaultSize="22" minSize="18" maxSize="40">
          <div className="h-full flex flex-col border-r border-border bg-background">
            {sidebarContent}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize="78" minSize="50">
          {mainContent}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
