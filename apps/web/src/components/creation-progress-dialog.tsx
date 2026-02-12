"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getCreationStatus } from "@/api/operations/contest-apis";
import type { CreationStatusResponse } from "@/types/contest";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

interface CreationProgressDialogProps {
  contestId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: (contestId: string) => void;
}

const STEP_LABELS: Record<string, string> = {
  PENDING: "Queued for processing...",
  GENERATING_RULES: "Analyzing PRD and generating contest rules...",
  GENERATING_CHAPTERS: "Generating chapter structure and tests...",
  SAVING_CHAPTERS: "Saving chapters to database...",
  COMPLETED: "Contest created successfully!",
  FAILED: "Contest creation failed",
};

export default function CreationProgressDialog({
  contestId,
  open,
  onOpenChange,
  onComplete,
}: CreationProgressDialogProps) {
  const [statusData, setStatusData] = useState<CreationStatusResponse | null>(null);
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    if (!open || !polling) return;

    const pollStatus = async () => {
      try {
        const response = await getCreationStatus(contestId);

        if (response.data) {
          setStatusData(response.data);

          if (
            response.data.creationJob?.status === "COMPLETED" ||
            response.data.creationJob?.status === "FAILED"
          ) {
            setPolling(false);
          }
        }
      } catch (error) {
        console.error("Failed to fetch creation status:", error);
      }
    };

    pollStatus();

    const interval = setInterval(pollStatus, 2000);

    return () => clearInterval(interval);
  }, [contestId, open, polling]);

  const job = statusData?.creationJob;
  const progress = job
    ? Math.round((job.completedSteps / job.totalSteps) * 100)
    : 0;
  const isInProgress = job && job.status !== "COMPLETED" && job.status !== "FAILED";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Creating Contest</DialogTitle>

        <div className="space-y-4 py-4">
          {job ? (
            <>
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>
                    {job.completedSteps} / {job.totalSteps} steps
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-none overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                {isInProgress && (
                  <>
                    <Loader2 className="animate-spin size-4" />
                    <span className="text-sm">
                      {job.currentStep || STEP_LABELS[job.status] || "Processing..."}
                    </span>
                  </>
                )}
                {job.status === "COMPLETED" && (
                  <>
                    <CheckCircle className="text-green-500 size-4" />
                    <span className="text-sm">
                      Contest created with {statusData?.chaptersGenerated ?? 0} chapters!
                    </span>
                  </>
                )}
                {job.status === "FAILED" && (
                  <>
                    <XCircle className="text-destructive size-4" />
                    <span className="text-sm">Contest creation failed</span>
                  </>
                )}
              </div>

              {/* Error Message */}
              {job.lastError && (
                <div className="text-xs text-muted-foreground bg-muted p-2 rounded-none">
                  {job.lastError}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Loader2 className="animate-spin size-4" />
              <span className="text-sm">Starting contest creation...</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          {job?.status === "COMPLETED" && onComplete && (
            <Button onClick={() => onComplete(contestId)}>
              View Contest
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={!!isInProgress}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
