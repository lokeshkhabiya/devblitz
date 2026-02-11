"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock, CheckCircle, PlayCircle, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ChapterProgress } from "@/types/participant";
import { getChapterCompletionPercentage } from "@/lib/participant-utils";
import { ChapterDescriptionView } from "@/components/chapter-description-view";

interface ParticipantChapterCardProps {
  chapter: ChapterProgress;
  contestId: string;
  isLocked: boolean;
}

export function ParticipantChapterCard({
  chapter,
  contestId,
  isLocked,
}: ParticipantChapterCardProps) {
  const completionPercentage = getChapterCompletionPercentage(
    chapter.passedTests,
    chapter.totalTests
  );

  const getStatusBadge = () => {
    if (isLocked) {
      return (
        <Badge variant="outline" className="bg-gray-500/10 text-gray-500 border-gray-500/20">
          <Lock className="mr-1 size-3" />
          Locked
        </Badge>
      );
    }

    if (chapter.status === "completed") {
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
          <CheckCircle className="mr-1 size-3" />
          Completed
        </Badge>
      );
    }

    if (chapter.status === "in-progress") {
      return (
        <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
          <PlayCircle className="mr-1 size-3" />
          In Progress
        </Badge>
      );
    }

    return (
      <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
        <PlayCircle className="mr-1 size-3" />
        Not Started
      </Badge>
    );
  };

  const card = (
    <Card
      className={`rounded-none ${
        isLocked
          ? "opacity-60 cursor-not-allowed"
          : "hover:shadow-lg transition-shadow cursor-pointer"
      }`}
    >
        <CardHeader>
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold">
                {chapter.order}
              </div>
              {getStatusBadge()}
            </div>
            {!isLocked && <ChevronRight className="size-5 text-muted-foreground" />}
          </div>
          <CardTitle className="line-clamp-2">{chapter.name}</CardTitle>
        </CardHeader>

        <CardContent>
          {chapter.description && (
            <div className="mb-4">
              <ChapterDescriptionView
                description={chapter.description}
                compact
              />
            </div>
          )}

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-semibold">{completionPercentage}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  isLocked ? "bg-gray-400" : "bg-primary"
                }`}
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {chapter.passedTests}/{chapter.totalTests} tests passed
              </span>
              <span>
                {chapter.earnedPoints}/{chapter.maxPoints} pts
              </span>
            </div>
          </div>

          {/* Threshold Info (if not completed) */}
          {!isLocked && chapter.status !== "completed" && (
            <div className="mt-3 p-2 bg-muted/50 rounded text-xs text-muted-foreground">
              Pass {chapter.minPassThreshold}% to unlock next chapter
            </div>
          )}

          {/* Locked Message */}
          {isLocked && (
            <div className="mt-3 p-2 bg-gray-500/10 border border-gray-500/20 rounded text-xs text-gray-600 dark:text-gray-400">
              Complete previous chapter to unlock
            </div>
          )}
        </CardContent>
    </Card>
  );

  if (isLocked) {
    return <div>{card}</div>;
  }

  return <Link href={`/contests/${contestId}/chapter/${chapter.uuid}`}>{card}</Link>;
}
