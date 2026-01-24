"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { toast } from "sonner";

interface DownloadTestFileButtonProps {
  chapterUuid: string;
  chapterName: string;
  onDownloaded?: () => void;
}

export function DownloadTestFileButton({
  chapterUuid,
  chapterName,
  onDownloaded,
}: DownloadTestFileButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      // Get presigned URL from backend
      const response = await apiClient<{ url: string }>(
        `/chapters/${chapterUuid}/test-file`
      );

      if (response.success && response.data?.url) {
        // Create a temporary anchor element to trigger download
        const link = document.createElement("a");
        link.href = response.data.url;
        link.download = `${chapterName.replace(/\s+/g, "-")}-tests.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success("Test file downloaded successfully!");
        onDownloaded?.();
      } else {
        throw new Error("Failed to get download URL");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to download test file"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      onClick={handleDownload}
      disabled={isDownloading}
      className="flex-shrink-0"
    >
      <Download className="mr-2 size-4" />
      {isDownloading ? "Downloading..." : "Download Tests"}
    </Button>
  );
}
