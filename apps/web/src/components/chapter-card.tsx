"use client";

import type { Chapter, TestFileStatus, Test } from "@/types/contest";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Edit2, Trash2 } from "lucide-react";
import { useState } from "react";
import TestsList from "@/components/tests-list";
import { ChapterDescriptionView } from "@/components/chapter-description-view";

interface ChapterCardProps {
  chapter: Chapter;
  isEditable: boolean;
  contestId: string;
  onEdit?: (chapter: Chapter) => void;
  onDelete?: (chapterId: string) => void;
  onTestUpdate?: (chapterId: string, tests: Test[]) => void;
}

function getTestFileStatusVariant(status: TestFileStatus): "default" | "secondary" | "outline" | "destructive" | "success" | "warning" {
  switch (status) {
    case "READY":
      return "success";
    case "GENERATING":
      return "warning";
    case "QUEUED":
      return "secondary";
    case "FAILED":
      return "destructive";
    case "NONE":
    default:
      return "outline";
  }
}

export default function ChapterCard({
  chapter,
  isEditable,
  contestId,
  onEdit,
  onDelete,
  onTestUpdate,
}: ChapterCardProps) {
  const [expanded, setExpanded] = useState(false);

  const handleEdit = () => {
    if (onEdit) {
      onEdit(chapter);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(chapter.id);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">
                Chapter {chapter.order}: {chapter.name}
              </CardTitle>
              <Badge variant={getTestFileStatusVariant(chapter.testFileStatus)}>
                {chapter.testFileStatus}
              </Badge>
            </div>
            {chapter.description && (
              <CardDescription>
                <ChapterDescriptionView
                  description={chapter.description}
                  className="text-sm space-y-2"
                  collapsible
                />
              </CardDescription>
            )}
          </div>

          {isEditable && (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleEdit}
                disabled={!onEdit}
              >
                <Edit2 />
                <span className="sr-only">Edit chapter</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleDelete}
                disabled={!onDelete}
              >
                <Trash2 />
                <span className="sr-only">Delete chapter</span>
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Total Tests:</span>
            <span className="ml-2 font-medium">{chapter.totalTests}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Pass Threshold:</span>
            <span className="ml-2 font-medium">
              {chapter.minPassThreshold * 10}%
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Tests Created:</span>
            <span className="ml-2 font-medium">
              {chapter.tests?.length || 0}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <>
              <ChevronUp className="mr-2" />
              Hide Tests
            </>
          ) : (
            <>
              <ChevronDown className="mr-2" />
              View Tests ({chapter.tests?.length || 0})
            </>
          )}
        </Button>
      </CardFooter>

      {expanded && chapter.tests && (
        <div className="border-t px-4 pb-4">
          <TestsList
            tests={chapter.tests}
            isEditable={isEditable}
            chapterId={chapter.id}
            onTestUpdate={onTestUpdate}
          />
        </div>
      )}
    </Card>
  );
}
