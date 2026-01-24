"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Lock, AlertTriangle, Coins } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { toast } from "sonner";
import type { TestCaseResult } from "@/types/participant";

interface TestUnlockDialogProps {
  test: TestCaseResult;
  chapterUuid: string;
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  currentBalance?: number;
}

export function TestUnlockDialog({
  test,
  chapterUuid,
  open,
  onClose,
  onUnlocked,
  currentBalance = 0,
}: TestUnlockDialogProps) {
  const [isUnlocking, setIsUnlocking] = useState(false);

  const handleUnlock = async () => {
    setIsUnlocking(true);
    try {
      const response = await apiClient(
        `/chapters/${chapterUuid}/unlock-test/${test.testId}`,
        {
          method: "POST",
        }
      );

      if (response.success) {
        toast.success("Test unlocked successfully!");
        onUnlocked();
      } else {
        throw new Error(response.message || "Failed to unlock test");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to unlock test"
      );
    } finally {
      setIsUnlocking(false);
    }
  };

  const hasInsufficientFunds = currentBalance < test.unlockCost;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="size-5" />
            Unlock Test #{test.testNumber}
          </DialogTitle>
          <DialogDescription>
            View failure details for this test
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Test Info */}
          <div className="p-4 bg-muted/50 rounded-lg space-y-2">
            <div className="flex items-start justify-between">
              <span className="text-sm font-medium">Test Description:</span>
            </div>
            <p className="text-sm text-muted-foreground">{test.description}</p>
          </div>

          {/* Cost Information */}
          <div className="p-4 border border-amber-500/20 bg-amber-500/5 rounded-lg space-y-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
              <Coins className="size-5" />
              <span className="font-semibold">Unlock Cost</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">Cost:</span>
                <span className="ml-2 font-semibold">{test.unlockCost} points</span>
              </div>
              <div>
                <span className="text-muted-foreground">Current Balance:</span>
                <span
                  className={`ml-2 font-semibold ${
                    hasInsufficientFunds ? "text-red-500" : "text-green-500"
                  }`}
                >
                  {currentBalance} points
                </span>
              </div>
            </div>
            {!hasInsufficientFunds && (
              <div className="pt-2 border-t border-amber-500/20">
                <span className="text-muted-foreground">New Balance:</span>
                <span className="ml-2 font-semibold">
                  {currentBalance - test.unlockCost} points
                </span>
              </div>
            )}
          </div>

          {/* Warning for Insufficient Funds */}
          {hasInsufficientFunds && (
            <div className="p-4 border border-red-500/20 bg-red-500/5 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="size-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-600 dark:text-red-500 mb-1">
                    Insufficient Points
                  </p>
                  <p className="text-xs text-red-600/80 dark:text-red-500/80">
                    You need {test.unlockCost - currentBalance} more points to
                    unlock this test. Complete more tests to earn points.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Information */}
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <p className="text-xs text-blue-600 dark:text-blue-500">
              Unlocking this test will deduct {test.unlockCost} points from your
              total score and update your leaderboard position. You'll be able to
              view the detailed error message to help you fix the issue.
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onClose} disabled={isUnlocking}>
            Cancel
          </Button>
          <Button
            onClick={handleUnlock}
            disabled={isUnlocking || hasInsufficientFunds}
          >
            {isUnlocking ? "Unlocking..." : `Unlock for ${test.unlockCost} Points`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
