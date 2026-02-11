"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Target, Award, Scale } from "lucide-react";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
} from "@/components/ui/drawer";
import { RulesDrawerContent } from "./rules-drawer-content";
import type { ChapterDetail } from "@/types/participant";
import { getChapterCompletionPercentage } from "@/lib/participant-utils";
import { ChapterDescriptionView } from "@/components/chapter-description-view";

interface ChapterHeaderProps {
  chapter: ChapterDetail;
  contestId: string;
  rulesJson?: unknown;
}

export function ChapterHeader({
  chapter,
  contestId,
  rulesJson,
}: ChapterHeaderProps) {
  const progress = chapter.userProgress
    ? getChapterCompletionPercentage(
        chapter.userProgress.passedTests,
        chapter.totalTests
      )
    : 0;

  const getTestFileStatusColor = (status: string) => {
    switch (status) {
      case "READY":
        return "bg-green-500/10 text-green-500 border-border";
      case "GENERATING":
        return "bg-amber-500/10 text-amber-500 border-border";
      case "FAILED":
        return "bg-red-500/10 text-red-500 border-border";
      default:
        return "bg-gray-500/10 text-gray-500 border-border";
    }
  };

  return (
    <Card className="rounded-none border-border">
      <CardHeader>
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="bg-primary/10 text-primary border-border">
                Chapter {chapter.order}
              </Badge>
              <Badge
                variant="outline"
                className={getTestFileStatusColor(chapter.testFileStatus)}
              >
                {chapter.testFileStatus}
              </Badge>
            </div>
            <CardTitle className="text-2xl mb-2">{chapter.name}</CardTitle>
            {chapter.description && (
              <ChapterDescriptionView description={chapter.description} />
            )}
          </div>

          {/* Show Rules – opens rules drawer from the right */}
          <Drawer direction="right">
            <DrawerTrigger asChild>
              <Button
                variant="default"
                size="sm"
                className="shrink-0 gap-1.5"
              >
                <Scale className="size-4" />
                Show Rules
              </Button>
            </DrawerTrigger>
            <DrawerContent className="h-full w-full md:w-[40vw] md:min-w-[30vw] md:max-w-[40vw] rounded-none border-l">
              <RulesDrawerContent rules={rulesJson ?? null} />
            </DrawerContent>
          </Drawer>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid gap-4 md:grid-cols-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-none bg-blue-500/10">
              <BookOpen className="size-5 text-blue-500" />
            </div>
            <div>
              <div className="text-2xl font-bold">{chapter.totalTests}</div>
              <div className="text-xs text-muted-foreground">Total Tests</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-none bg-green-500/10">
              <Target className="size-5 text-green-500" />
            </div>
            <div>
              <div className="text-2xl font-bold">{chapter.minPassThreshold}%</div>
              <div className="text-xs text-muted-foreground">Pass Threshold</div>
            </div>
          </div>

          {chapter.userProgress && (
            <>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-none bg-amber-500/10">
                  <Award className="size-5 text-amber-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {chapter.userProgress.passedTests}/{chapter.totalTests}
                  </div>
                  <div className="text-xs text-muted-foreground">Tests Passed</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-none bg-purple-500/10">
                  <Award className="size-5 text-purple-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {chapter.userProgress.earnedPoints}/{chapter.userProgress.maxPoints}
                  </div>
                  <div className="text-xs text-muted-foreground">Points Earned</div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Progress Bar */}
        {chapter.userProgress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Overall Progress</span>
              <span className="font-semibold">{progress}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
