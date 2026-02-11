"use client";

import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TestStatusBadge } from "./test-status-badge";
import { TestUnlockDialog } from "./test-unlock-dialog";
import { ChevronDown, ChevronUp, Lock, AlertCircle } from "lucide-react";
import type { ChapterDetail, TestCaseResult } from "@/types/participant";
import { getTestDifficultyColor } from "@/lib/participant-utils";

interface TestCasesListProps {
  chapter: ChapterDetail;
  contestId: string;
  onTestUnlocked?: () => void;
}

// Extended test type from API that includes user results
interface TestWithResult {
  id: string;
  chapterId: string;
  testNumber: number;
  description: string;
  points: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  isLockedOnFail: boolean;
  unlockCost: number;
  status: "not-attempted" | "passed" | "failed-locked" | "failed-unlocked";
  earnedPoints: number;
  attempts: number;
  failureDetails?: string | { error: string; duration?: number; timestamp?: string; attemptNumber?: number } | null;
  viewed: boolean;
}

export function TestCasesList({
  chapter,
  contestId,
  onTestUnlocked,
}: TestCasesListProps) {
  const [expandedTests, setExpandedTests] = useState<Set<string>>(new Set());
  const [unlockDialogTest, setUnlockDialogTest] = useState<TestCaseResult | null>(null);

  // Use test results directly from the API (already merged with user progress)
  const testResults: TestCaseResult[] = (chapter.tests as TestWithResult[]).map((test) => {
    // Parse failure details if it's a string
    let failureDetails: string | undefined = undefined;
    if (test.failureDetails) {
      if (typeof test.failureDetails === 'string') {
        failureDetails = test.failureDetails;
      } else if (typeof test.failureDetails === 'object' && test.failureDetails.error) {
        failureDetails = test.failureDetails.error;
      }
    }

    return {
      testId: test.id,
      testNumber: test.testNumber,
      description: test.description,
      status: test.status,
      points: test.points,
      earnedPoints: test.earnedPoints,
      difficulty: test.difficulty,
      attempts: test.attempts,
      isLockedOnFail: test.isLockedOnFail,
      unlockCost: test.unlockCost,
      viewed: test.viewed,
      failureDetails,
    };
  });

  const toggleExpanded = (testId: string) => {
    setExpandedTests((prev) => {
      const next = new Set(prev);
      if (next.has(testId)) {
        next.delete(testId);
      } else {
        next.add(testId);
      }
      return next;
    });
  };

  const handleUnlockTest = (test: TestCaseResult) => {
    setUnlockDialogTest(test);
  };

  const canExpand = (test: TestCaseResult) => {
    return test.status === "failed-unlocked" && test.failureDetails;
  };

  return (
    <>
      <Card className="rounded-none border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="size-5" />
            Test Cases ({testResults.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-none border border-border">
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="w-24">Difficulty</TableHead>
                  <TableHead className="w-24 text-right">Points</TableHead>
                  <TableHead className="w-32 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {testResults.map((test) => {
                  const isLocked = test.status === "failed-locked";
                  const isNotAttempted = test.status === "not-attempted";

                  return (
                    <React.Fragment key={test.testId}>
                      <TableRow className="border-border">
                        <TableCell className="font-medium">
                          {test.testNumber}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {isLocked ? (
                              // For failed-locked tests, show lock icon and unlock CTA
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Lock className="size-4 text-red-500 flex-shrink-0" />
                                <span className="italic text-sm">
                                  Test failed - unlock to see details ({test.unlockCost} pts)
                                </span>
                              </div>
                            ) : isNotAttempted ? (
                              // For not attempted tests, show as locked (run CLI to see description)
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Lock className="size-4 flex-shrink-0" />
                                <span className="italic text-sm">
                                  {test.description}
                                </span>
                              </div>
                            ) : (
                              // For passed or unlocked tests, show description normally
                              <span className="line-clamp-2">{test.description}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <TestStatusBadge status={test.status} />
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={getTestDifficultyColor(test.difficulty)}
                          >
                            {test.difficulty}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {test.earnedPoints}/{test.points}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Unlock button for locked failed tests */}
                            {isLocked && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUnlockTest(test)}
                              >
                                <Lock className="mr-1 size-3" />
                                Unlock ({test.unlockCost} pts)
                              </Button>
                            )}

                            {/* Expand button for failed unlocked tests */}
                            {canExpand(test) && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => toggleExpanded(test.testId)}
                              >
                                {expandedTests.has(test.testId) ? (
                                  <>
                                    <ChevronUp className="mr-1 size-4" />
                                    Hide
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="mr-1 size-4" />
                                    Details
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Expanded Row for Failure Details */}
                      {expandedTests.has(test.testId) && test.failureDetails && (
                        <TableRow className="border-border">
                          <TableCell colSpan={6} className="bg-muted/30">
                            <div className="py-3 px-4 space-y-2">
                              <h4 className="font-semibold text-sm">Failure Details:</h4>
                              <div className="p-3 bg-background rounded-none border border-border">
                                <pre className="text-xs text-red-600 dark:text-red-400 whitespace-pre-wrap font-mono">
                                  {test.failureDetails}
                                </pre>
                              </div>
                              {test.attempts > 0 && (
                                <p className="text-xs text-muted-foreground">
                                  Attempts: {test.attempts}
                                </p>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Summary */}
          <div className="mt-4 p-4 bg-muted/50 rounded-none">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Total Tests:</span>
                <span className="ml-2 font-semibold">{testResults.length}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Passed:</span>
                <span className="ml-2 font-semibold text-green-600 dark:text-green-500">
                  {testResults.filter((t) => t.status === "passed").length}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Failed:</span>
                <span className="ml-2 font-semibold text-red-600 dark:text-red-500">
                  {testResults.filter((t) => t.status.startsWith("failed")).length}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Not Attempted:</span>
                <span className="ml-2 font-semibold text-gray-600 dark:text-gray-500">
                  {testResults.filter((t) => t.status === "not-attempted").length}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Unlock Dialog */}
      {unlockDialogTest && (
        <TestUnlockDialog
          test={unlockDialogTest}
          chapterUuid={chapter.uuid}
          open={!!unlockDialogTest}
          onClose={() => setUnlockDialogTest(null)}
          onUnlocked={() => {
            setUnlockDialogTest(null);
            onTestUnlocked?.();
          }}
          currentBalance={chapter.userProgress?.totalScore ?? 0}
        />
      )}
    </>
  );
}
