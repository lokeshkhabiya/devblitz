"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendingUp, TrendingDown, Clock, Target } from "lucide-react";
import Link from "next/link";
import type { RecentSubmission } from "@/types/participant";
import { formatAbsoluteTime } from "@/lib/participant-utils";

interface SubmissionHistoryCardProps {
  title: string;
  submissions: RecentSubmission[];
}

export function SubmissionHistoryCard({
  title,
  submissions,
}: SubmissionHistoryCardProps) {
  // Calculate best submission
  const bestSubmission = submissions.reduce((best, current) =>
    current.percentage > best.percentage ? current : best
  );

  // Calculate stats
  const totalSubmissions = submissions.length;
  const averageScore =
    submissions.reduce((sum, s) => sum + s.percentage, 0) / totalSubmissions;
  const perfectScores = submissions.filter((s) => s.percentage === 100).length;

  return (
    <Card className="rounded-none">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle>{title}</CardTitle>
          <Badge variant="outline">{totalSubmissions} submissions</Badge>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div className="p-3 bg-muted/50 rounded-none">
            <div className="flex items-center gap-2 mb-1">
              <Target className="size-4 text-green-500" />
              <span className="text-xs text-muted-foreground">Best Score</span>
            </div>
            <div className="text-2xl font-bold">{bestSubmission.percentage}%</div>
          </div>

          <div className="p-3 bg-muted/50 rounded-none">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="size-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Average</span>
            </div>
            <div className="text-2xl font-bold">{averageScore.toFixed(1)}%</div>
          </div>

          <div className="p-3 bg-muted/50 rounded-none">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="size-4 text-amber-500" />
              <span className="text-xs text-muted-foreground">Attempts</span>
            </div>
            <div className="text-2xl font-bold">{totalSubmissions}</div>
          </div>

          <div className="p-3 bg-muted/50 rounded-none">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="size-4 text-purple-500" />
              <span className="text-xs text-muted-foreground">Perfect</span>
            </div>
            <div className="text-2xl font-bold">{perfectScores}</div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="rounded-none border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chapter</TableHead>
                <TableHead className="w-32">Score</TableHead>
                <TableHead className="w-32">Progress</TableHead>
                <TableHead className="w-40">Submitted</TableHead>
                <TableHead className="w-24">Trend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((submission, index) => {
                const previousSubmission = submissions[index + 1];
                const scoreDelta = previousSubmission
                  ? submission.percentage - previousSubmission.percentage
                  : 0;
                const isImprovement = scoreDelta > 0;
                const isFirstSubmission = index === submissions.length - 1;
                const isBest = submission.id === bestSubmission.id;

                return (
                  <TableRow
                    key={submission.id}
                    className={isBest ? "bg-green-500/5" : ""}
                  >
                    <TableCell>
                      <Link
                        href={`/contests/${submission.contestId}/chapter/${submission.chapterUuid}`}
                        className="hover:underline"
                      >
                        <div className="font-medium">{submission.chapterName}</div>
                        <div className="text-xs text-muted-foreground">
                          {submission.contestName}
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          {submission.score}/{submission.maxScore}
                        </span>
                        {isBest && (
                          <Badge
                            variant="outline"
                            className="bg-green-500/10 text-green-500 border-green-500/20"
                          >
                            Best
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="text-sm font-medium">
                          {submission.percentage.toFixed(1)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {submission.passedTests}/{submission.totalTests} passed
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatAbsoluteTime(submission.submittedAt)}
                    </TableCell>
                    <TableCell>
                      {isFirstSubmission ? (
                        <span className="text-xs text-muted-foreground">-</span>
                      ) : isImprovement ? (
                        <div className="flex items-center gap-1 text-green-600 dark:text-green-500">
                          <TrendingUp className="size-4" />
                          <span className="text-xs font-semibold">
                            +{scoreDelta.toFixed(1)}%
                          </span>
                        </div>
                      ) : scoreDelta < 0 ? (
                        <div className="flex items-center gap-1 text-red-600 dark:text-red-500">
                          <TrendingDown className="size-4" />
                          <span className="text-xs font-semibold">
                            {scoreDelta.toFixed(1)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">=</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
