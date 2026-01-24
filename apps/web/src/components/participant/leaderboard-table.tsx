"use client";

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
import { Trophy, Medal, ChevronLeft, ChevronRight } from "lucide-react";
import type { LeaderboardEntry } from "@/types/participant";
import { formatPoints, formatSubmissionTime } from "@/lib/participant-utils";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  currentUserEntry?: LeaderboardEntry;
  onPageChange: (page: number) => void;
  aroundMeMode: boolean;
}

export function LeaderboardTable({
  entries,
  currentPage,
  totalPages,
  totalCount,
  currentUserEntry,
  onPageChange,
  aroundMeMode,
}: LeaderboardTableProps) {
  const getRankDisplay = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="flex items-center gap-2">
          <Medal className="size-5 text-yellow-500" />
          <span className="font-bold text-yellow-600 dark:text-yellow-500">1st</span>
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center gap-2">
          <Medal className="size-5 text-gray-400" />
          <span className="font-bold text-gray-600 dark:text-gray-400">2nd</span>
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center gap-2">
          <Medal className="size-5 text-amber-600" />
          <span className="font-bold text-amber-700 dark:text-amber-600">3rd</span>
        </div>
      );
    }
    return <span className="font-semibold">#{rank}</span>;
  };

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5" />
            Leaderboard
            {aroundMeMode && currentUserEntry && (
              <Badge variant="outline" className="ml-2">
                Around You (±10 positions)
              </Badge>
            )}
          </CardTitle>
          <div className="text-sm text-muted-foreground">
            {totalCount} total participants
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Current User's Position (if not in view) */}
        {currentUserEntry && !aroundMeMode && !entries.some((e) => e.isCurrentUser) && (
          <div className="mb-4 p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {getRankDisplay(currentUserEntry.rank)}
                </div>
                <div>
                  <p className="font-semibold">
                    {currentUserEntry.userName} <span className="text-primary">(You)</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {currentUserEntry.chaptersCompleted} chapters completed
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">
                  {formatPoints(currentUserEntry.totalPoints)}
                </div>
                <div className="text-xs text-muted-foreground">points</div>
              </div>
            </div>
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Rank</TableHead>
                <TableHead>Participant</TableHead>
                <TableHead className="w-32 text-right">Points</TableHead>
                <TableHead className="w-32 text-center">Chapters</TableHead>
                <TableHead className="w-40 text-right">Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <p className="text-sm text-muted-foreground">
                      No participants yet
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow
                    key={entry.userId}
                    className={entry.isCurrentUser ? "bg-primary/5" : ""}
                  >
                    <TableCell>{getRankDisplay(entry.rank)}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {entry.userName}
                          {entry.isCurrentUser && (
                            <Badge
                              variant="outline"
                              className="ml-2 bg-primary/10 text-primary border-primary/20"
                            >
                              You
                            </Badge>
                          )}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="font-semibold">
                        {formatPoints(entry.totalPoints)}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{entry.chaptersCompleted}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatSubmissionTime(entry.lastUpdated)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {!aroundMeMode && totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
