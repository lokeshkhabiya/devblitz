"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Lock, CheckCircle, PlayCircle } from "lucide-react";
import Link from "next/link";
import type { ChapterProgress } from "@/types/participant";
import { getChapterCompletionPercentage } from "@/lib/participant-utils";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
} from "@/components/ui/drawer";
import { LeaderboardDrawerContent } from "@/components/participant/leaderboard-drawer-content";

interface ChapterSidebarProps {
  contestId: string;
  currentChapterUuid: string;
  chapters: ChapterProgress[];
  participantStats?: {
    totalScore: number;
    rank: number;
  };
  currentUserId?: string | null;
}

export function ChapterSidebar({
  contestId,
  currentChapterUuid,
  chapters,
  participantStats,
  currentUserId,
}: ChapterSidebarProps) {
  const getStatusIcon = (chapter: ChapterProgress, isLocked: boolean) => {
    if (isLocked) {
      return <Lock className="size-4 text-gray-500" />;
    }
    if (chapter.status === "completed") {
      return <CheckCircle className="size-4 text-green-500" />;
    }
    if (chapter.status === "in-progress") {
      return <PlayCircle className="size-4 text-blue-500" />;
    }
    return <PlayCircle className="size-4 text-amber-500" />;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Stats Card – opens leaderboard drawer from the left */}
      {participantStats && (
        <div className="p-4 border-b border-border">
          <Drawer direction="left">
            <DrawerTrigger asChild>
              <Card
                className="rounded-none bg-gradient-to-br from-primary/10 to-primary/5 border border-border cursor-pointer transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                tabIndex={0}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Trophy className="size-5 text-primary" />
                    <h3 className="font-semibold">Your Stats</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-2xl font-bold">{participantStats.totalScore}</div>
                      <div className="text-xs text-muted-foreground">Total Points</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">#{participantStats.rank}</div>
                      <div className="text-xs text-muted-foreground">Rank</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </DrawerTrigger>
            <DrawerContent className="h-full w-full md:w-[40vw] md:min-w-[30vw] md:max-w-[40vw] rounded-none border-r">
              <LeaderboardDrawerContent
                contestId={contestId}
                currentUserId={currentUserId}
              />
            </DrawerContent>
          </Drawer>
        </div>
      )}

      {/* Chapters List */}
      <div className="flex-1 overflow-auto p-4">
        <h3 className="font-semibold mb-3 px-2">Chapters</h3>
        <div className="flex flex-col gap-4">
          {chapters.map((chapter) => {
            const isLocked = !chapter.isUnlocked;
            const isCurrent = chapter.uuid === currentChapterUuid;
            const progress = getChapterCompletionPercentage(
              chapter.passedTests,
              chapter.totalTests
            );
            const chapterCard = (
              <div
                className={`
                    p-3 rounded-none border transition-colors
                    ${isCurrent ? "bg-primary/10 border-border" : "border-border"}
                    ${isLocked ? "opacity-60 cursor-not-allowed" : "hover:bg-muted/50 cursor-pointer"}
                  `}
              >
                <div className="flex items-start gap-3">
                  {/* Chapter Number */}
                  <div
                    className={`
                        w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0
                        ${isCurrent ? "bg-primary text-primary-foreground" : "bg-muted"}
                      `}
                  >
                    {chapter.order}
                  </div>

                  {/* Chapter Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="font-medium text-sm line-clamp-1">
                        {chapter.name}
                      </h4>
                      {getStatusIcon(chapter, isLocked)}
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-2">
                      <div className="w-full bg-muted rounded-full h-1">
                        <div
                          className={`h-1 rounded-full transition-all ${
                            isLocked ? "bg-gray-400" : "bg-primary"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {chapter.passedTests}/{chapter.totalTests} tests
                      </span>
                      <span>{chapter.earnedPoints} pts</span>
                    </div>
                  </div>
                </div>
              </div>
            );

            if (isLocked) {
              return <div key={chapter.uuid}>{chapterCard}</div>;
            }

            return (
              <Link
                key={chapter.uuid}
                href={`/contests/${contestId}/chapter/${chapter.uuid}`}
              >
                {chapterCard}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
