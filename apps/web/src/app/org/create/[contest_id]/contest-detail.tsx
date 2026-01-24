"use client";

import type { Contest, ContestStatus, Chapter, Test } from "@/types/contest";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { ArrowLeft, Send, Edit2, Eye } from "lucide-react";
import ChapterCard from "@/components/chapter-card";
import PublishProgressDialog from "@/components/publish-progress-dialog";
import EditContestDialog from "@/components/edit-contest-dialog";
import ChapterDialog from "@/components/chapter-dialog";

interface ContestDetailClientProps {
  contest: Contest;
}

function getStatusVariant(status: ContestStatus): "default" | "secondary" | "outline" | "destructive" | "success" | "info" {
  switch (status) {
    case "DRAFT":
      return "outline";
    case "UPCOMING":
      return "info";
    case "ACTIVE":
      return "success";
    case "COMPLETED":
      return "secondary";
    case "CANCELLED":
      return "destructive";
    default:
      return "outline";
  }
}

// Helper function to reorder chapters sequentially
function reorderChaptersSequentially(chapters: Chapter[]): Chapter[] {
  return chapters
    .sort((a, b) => a.order - b.order)
    .map((chapter, index) => ({
      ...chapter,
      order: index + 1,
    }));
}

export default function ContestDetailClient({
  contest: initialContest,
}: ContestDetailClientProps) {
  const router = useRouter();
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [contest, setContest] = useState<Contest>(initialContest);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Dialog states
  const [editContestDialogOpen, setEditContestDialogOpen] = useState(false);
  const [chapterDialogOpen, setChapterDialogOpen] = useState(false);
  const [chapterDialogMode, setChapterDialogMode] = useState<"create" | "edit">("create");
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  
  const isEditable = contest.status === "DRAFT";

  const handlePublish = async () => {
    try {
      setIsPublishing(true);
      await apiClient(`/api/contest/${contest.id}/publish`, { method: "POST" });
      setPublishDialogOpen(true);
      toast.success("Publishing started! Generating test files...");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to publish"
      );
      setIsPublishing(false);
    }
  };

  const handleBack = () => {
    router.push("/org/dashboard");
  };

  // Update contest function
  const updateContest = useCallback(async (updatedContest: Contest) => {
    try {
      setIsUpdating(true);
      
      // Prepare payload with all chapters and tests
      const payload: any = {
        name: updatedContest.name,
        description: updatedContest.description || undefined,
        startDate: updatedContest.startDate || undefined,
        endDate: updatedContest.endDate || undefined,
        isTimed: updatedContest.isTimed.toString(),
      };

      // Include chapters with their tests
      if (updatedContest.chapters && updatedContest.chapters.length > 0) {
        payload.chapters = updatedContest.chapters.map((chapter) => ({
          id: chapter.id,
          name: chapter.name,
          description: chapter.description || undefined,
          order: chapter.order,
          totalTests: chapter.totalTests,
          minPassThreshold: chapter.minPassThreshold,
          tests: (chapter.tests || []).map((test) => ({
            id: test.id,
            description: test.description,
            points: test.points,
            difficulty: test.difficulty,
          })),
        }));
      }

      const response = await apiClient<Contest>(
        `/contest/${contest.id}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      if (response.data) {
        const updatedContest = response.data as Contest;
        setContest(updatedContest);
        router.refresh();
        return updatedContest;
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update contest"
      );
      throw error;
    } finally {
      setIsUpdating(false);
    }
  }, [contest.id, router]);

  // Handle contest update success
  const handleContestUpdateSuccess = useCallback(() => {
    router.refresh();
  }, [router]);

  // Handle add chapter
  const handleAddChapter = useCallback(() => {
    const maxOrder = contest.chapters?.length
      ? Math.max(...contest.chapters.map((ch) => ch.order))
      : 0;
    setEditingChapter(null);
    setChapterDialogMode("create");
    setChapterDialogOpen(true);
  }, [contest.chapters]);

  // Handle edit chapter
  const handleEditChapter = useCallback((chapter: Chapter) => {
    setEditingChapter(chapter);
    setChapterDialogMode("edit");
    setChapterDialogOpen(true);
  }, []);

  // Handle delete chapter
  const handleDeleteChapter = useCallback(async (chapterId: string) => {
    if (!confirm("Are you sure you want to delete this chapter? This action cannot be undone.")) {
      return;
    }

    try {
      setIsUpdating(true);
      const remainingChapters = (contest.chapters || []).filter(
        (ch) => ch.id !== chapterId
      );
      
      // Reorder chapters sequentially
      const reorderedChapters = reorderChaptersSequentially(remainingChapters);
      
      const updatedContest: Contest = {
        ...contest,
        chapters: reorderedChapters,
      };

      await updateContest(updatedContest);
      toast.success("Chapter deleted successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete chapter"
      );
    } finally {
      setIsUpdating(false);
    }
  }, [contest, updateContest]);

  // Handle chapter dialog success
  const handleChapterDialogSuccess = useCallback(async (chapterData: {
    id: string;
    name: string;
    description: string;
    order: number;
    totalTests: number;
    minPassThreshold: number;
    tests: Array<{ id: string; description: string; points: number; difficulty: "EASY" | "MEDIUM" | "HARD" }>;
  }) => {
    try {
      setIsUpdating(true);
      let updatedChapters: Chapter[];

      if (chapterDialogMode === "create") {
        // Add new chapter
        const newChapter: Chapter = {
          id: chapterData.id,
          contestId: contest.id,
          name: chapterData.name,
          uuid: `temp-${Date.now()}`,
          order: chapterData.order,
          description: chapterData.description || null,
          totalTests: chapterData.totalTests,
          minPassThreshold: chapterData.minPassThreshold,
          testFileStatus: "NONE",
          testFileVersion: 0,
          testFileS3Key: null,
          testFileHash: null,
          testFileError: null,
          expectations: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          tests: chapterData.tests.map((t) => ({
            id: t.id,
            chapterId: chapterData.id,
            description: t.description,
            points: t.points,
            difficulty: t.difficulty,
            isLockedOnFail: false,
            unlockCost: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })),
        };

        updatedChapters = [...(contest.chapters || []), newChapter];
      } else {
        // Update existing chapter
        updatedChapters = (contest.chapters || []).map((ch) =>
          ch.id === chapterData.id
            ? {
                ...ch,
                name: chapterData.name,
                description: chapterData.description || null,
                order: chapterData.order,
                totalTests: chapterData.totalTests,
                minPassThreshold: chapterData.minPassThreshold,
                tests: chapterData.tests.map((t) => ({
                  id: t.id,
                  chapterId: ch.id,
                  description: t.description,
                  points: t.points,
                  difficulty: t.difficulty,
                  isLockedOnFail: false,
                  unlockCost: 0,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                })),
              }
            : ch
        );
      }

      // Reorder chapters sequentially
      const reorderedChapters = reorderChaptersSequentially(updatedChapters);

      const updatedContest: Contest = {
        ...contest,
        chapters: reorderedChapters,
      };

      await updateContest(updatedContest);
      toast.success(
        chapterDialogMode === "create"
          ? "Chapter added successfully"
          : "Chapter updated successfully"
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save chapter"
      );
    } finally {
      setIsUpdating(false);
    }
  }, [contest, chapterDialogMode, updateContest]);

  // Handle test operations (passed to ChapterCard)
  const handleTestUpdate = useCallback(async (
    chapterId: string,
    updatedTests: Test[]
  ) => {
    try {
      setIsUpdating(true);
      const updatedChapters = (contest.chapters || []).map((ch) =>
        ch.id === chapterId
          ? { ...ch, tests: updatedTests }
          : ch
      );

      const updatedContest: Contest = {
        ...contest,
        chapters: updatedChapters,
      };

      await updateContest(updatedContest);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update test"
      );
    } finally {
      setIsUpdating(false);
    }
  }, [contest, updateContest]);

  return (
    <div className="container mx-auto p-4 sm:p-6 max-w-8xl">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="mb-4"
        >
          <ArrowLeft className="mr-2" />
          Back to Dashboard
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold wrap-break-words">{contest.name}</h1>
              <Badge variant={getStatusVariant(contest.status)} className="shrink-0">
                {contest.status}
              </Badge>
            </div>
            {contest.description && (
              <p className="text-muted-foreground wrap-break-words">{contest.description}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {isEditable ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 sm:flex-initial"
                  onClick={() => setEditContestDialogOpen(true)}
                  disabled={isUpdating}
                >
                  <Edit2 className="mr-2" />
                  Edit Details
                </Button>
                <Button
                  size="sm"
                  onClick={handlePublish}
                  disabled={isPublishing || !contest.chapters?.length}
                  className="flex-1 sm:flex-initial"
                >
                  <Send className="mr-2" />
                  {isPublishing ? "Publishing..." : "Publish Contest"}
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <Eye className="mr-2" />
                View Only
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Contest Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Start Date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {contest.startDate
                ? new Date(contest.startDate).toLocaleString()
                : "Not set"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">End Date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {contest.endDate
                ? new Date(contest.endDate).toLocaleString()
                : "Not set"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Time Limit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{contest.isTimed ? "Enabled" : "Disabled"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Chapters & Tests */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl sm:text-2xl font-semibold">
            Chapters ({contest.chapters?.length || 0})
          </h2>
          {isEditable && (
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={handleAddChapter}
              disabled={isUpdating}
            >
              Add Chapter
            </Button>
          )}
        </div>

        {contest.chapters && contest.chapters.length > 0 ? (
          <div className="space-y-4">
            {contest.chapters
              .sort((a, b) => a.order - b.order)
              .map((chapter) => (
                <ChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  isEditable={isEditable}
                  contestId={contest.id}
                  onEdit={handleEditChapter}
                  onDelete={handleDeleteChapter}
                  onTestUpdate={handleTestUpdate}
                />
              ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No chapters yet. Chapters will be generated after contest
              creation.
            </CardContent>
          </Card>
        )}
      </div>

      {/* Publish Progress Dialog */}
      {publishDialogOpen && (
        <PublishProgressDialog
          contestId={contest.id}
          open={publishDialogOpen}
          onOpenChange={(open) => {
            setPublishDialogOpen(open);
            if (!open) {
              setIsPublishing(false);
              router.refresh();
            }
          }}
        />
      )}

      {/* Edit Contest Dialog */}
      <EditContestDialog
        open={editContestDialogOpen}
        onOpenChange={setEditContestDialogOpen}
        contest={contest}
        onSuccess={handleContestUpdateSuccess}
      />

      {/* Chapter Dialog */}
      <ChapterDialog
        open={chapterDialogOpen}
        onOpenChange={setChapterDialogOpen}
        chapter={editingChapter}
        mode={chapterDialogMode}
        maxOrder={
          contest.chapters?.length
            ? Math.max(...contest.chapters.map((ch) => ch.order))
            : 0
        }
        onSuccess={handleChapterDialogSuccess}
      />
    </div>
  );
}
