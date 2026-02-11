"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import Link from "next/link";
import type { RecentSubmission } from "@/types/participant";
import { formatSubmissionTime } from "@/lib/participant-utils";

interface RecentSubmissionsCardProps {
  submissions: RecentSubmission[];
}

export function RecentSubmissionsCard({ submissions }: RecentSubmissionsCardProps) {
  if (submissions.length === 0) {
    return (
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="size-5" />
            Recent Submissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No submissions yet. Start solving challenges!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-none">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="size-5" />
            Recent Submissions
          </CardTitle>
          <Link href="/submissions">
            <Button variant="ghost" size="sm">
              View All
              <ChevronRight className="ml-1 size-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {submissions.slice(0, 5).map((submission) => {
            const scorePercentage = (submission.score / submission.maxScore) * 100;
            const isGoodScore = scorePercentage >= 80;

            return (
              <Link
                key={submission.id}
                href={`/contests/${submission.contestId}/chapter/${submission.chapterUuid}`}
                className="block"
              >
                <div className="flex items-center justify-between p-3 border rounded-none hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm truncate">
                        {submission.chapterName}
                      </h4>
                      {isGoodScore ? (
                        <TrendingUp className="size-3 text-green-500 flex-shrink-0" />
                      ) : (
                        <TrendingDown className="size-3 text-amber-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {submission.contestName}
                    </p>
                  </div>
                  <div className="ml-4 text-right flex-shrink-0">
                    <div className="font-semibold text-sm">
                      {submission.score}/{submission.maxScore}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatSubmissionTime(submission.submittedAt)}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
