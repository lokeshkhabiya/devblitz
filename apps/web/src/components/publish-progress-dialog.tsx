"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api-client";
import type { PublishStatusResponse } from "@/types/contest";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

interface PublishProgressDialogProps {
  contestId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PublishProgressDialog({
  contestId,
  open,
  onOpenChange,
}: PublishProgressDialogProps) {
  const [statusData, setStatusData] = useState<PublishStatusResponse | null>(null);
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    if (!open || !polling) return;

    const pollStatus = async () => {
      try {
        const response = await apiClient<PublishStatusResponse>(
          `/api/contest/${contestId}/publish-status`
        );

        if (response.data) {
          setStatusData(response.data);

          // Stop polling if completed or failed
          if (
            response.data.publishJob?.status === "COMPLETED" ||
            response.data.publishJob?.status === "FAILED"
          ) {
            setPolling(false);
          }
        }
      } catch (error) {
        console.error("Failed to fetch publish status:", error);
      }
    };

    // Initial fetch
    pollStatus();

    // Poll every 2 seconds
    const interval = setInterval(pollStatus, 2000);

    return () => clearInterval(interval);
  }, [contestId, open, polling]);

  const job = statusData?.publishJob;
  const progress = job
    ? Math.round((job.completedChapters / job.totalChapters) * 100)
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Publishing Contest</DialogTitle>

        <div className="space-y-4 py-4">
          {job ? (
            <>
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>
                    {job.completedChapters} / {job.totalChapters} chapters
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                {job.status === "GENERATING" && (
                  <>
                    <Loader2 className="animate-spin size-4" />
                    <span className="text-sm">Generating test files...</span>
                  </>
                )}
                {job.status === "COMPLETED" && (
                  <>
                    <CheckCircle className="text-green-500 size-4" />
                    <span className="text-sm">
                      Publishing completed successfully!
                    </span>
                  </>
                )}
                {job.status === "FAILED" && (
                  <>
                    <XCircle className="text-destructive size-4" />
                    <span className="text-sm">Publishing failed</span>
                  </>
                )}
              </div>

              {/* Failed Chapters */}
              {job.failedChapters > 0 && (
                <div className="text-sm text-destructive">
                  {job.failedChapters} chapter(s) failed to generate
                </div>
              )}

              {/* Error Message */}
              {job.lastError && (
                <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                  {job.lastError}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Loader2 className="animate-spin size-4" />
              <span className="text-sm">Loading publish status...</span>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={polling && job?.status === "GENERATING"}
          >
            {job?.status === "COMPLETED" ? "Done" : "Close"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
