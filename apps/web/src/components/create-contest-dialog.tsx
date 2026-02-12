"use client";

import { useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createContest } from "@/api/operations/contest-apis";
import { useState } from "react";

interface CreateContestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const contestSchema = z.object({
  name: z.string().min(1, "Contest name is required"),
  description: z.string().min(1, "Description is required"),
  prdUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isTimed: z.boolean(),
});

export default function CreateContestDialog({
  open,
  onOpenChange,
}: CreateContestDialogProps) {
  const router = useRouter();
  const [prdFile, setPrdFile] = useState<File | null>(null);
  const [uploadMode, setUploadMode] = useState<"file" | "url">("file");

  const form = useForm({
    defaultValues: {
      name: "",
      description: "",
      prdUrl: "",
      startDate: "",
      endDate: "",
      isTimed: false,
    },
    onSubmit: async ({ value }) => {
      try {
        // Validate PRD input
        if (uploadMode === "file" && !prdFile) {
          toast.error("Please upload a PRD file");
          return;
        }
        if (uploadMode === "url" && !value.prdUrl) {
          toast.error("Please provide a PRD URL");
          return;
        }

        // Create FormData for multipart upload
        const formData = new FormData();
        formData.append("name", value.name);
        formData.append("description", value.description);
        formData.append("isTimed", value.isTimed.toString());

        if (value.startDate) formData.append("startDate", value.startDate);
        if (value.endDate) formData.append("endDate", value.endDate);

        if (uploadMode === "file" && prdFile) {
          formData.append("prd", prdFile);
        } else if (uploadMode === "url" && value.prdUrl) {
          formData.append("prdUrl", value.prdUrl);
        }

        const result = await createContest(formData);

        toast.success("Contest created successfully! Generating chapters...");
        onOpenChange(false);
        form.reset();
        setPrdFile(null);

        if (result.data?.contestId) {
          router.push(`/org/create/${result.data.contestId}`);
        } else {
          router.refresh();
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to create contest"
        );
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>Create New Contest</DialogTitle>
        <DialogDescription>
          Fill in the details below to create a new contest. The system will
          generate chapters and tests based on the PRD.
        </DialogDescription>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4 mt-4"
        >
          {/* Contest Name */}
          <form.Field name="name">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>
                  Contest Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="e.g., Full Stack Developer Challenge"
                />
                {field.state.meta.errors.length > 0 && (
                  <p className="text-xs text-destructive">
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {/* Description */}
          <form.Field name="description">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>
                  Description <span className="text-destructive">*</span>
                </Label>
                <textarea
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  className="w-full min-h-[100px] p-2 text-xs border border-border rounded-none bg-background focus:outline-none focus:ring-2 focus:ring-ring dark:bg-input/30 dark:border-input"
                  placeholder="Brief description of the contest"
                />
                {field.state.meta.errors.length > 0 && (
                  <p className="text-xs text-destructive">
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {/* PRD Upload Mode Toggle */}
          <div className="space-y-2">
            <Label>
              PRD Source <span className="text-destructive">*</span>
            </Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={uploadMode === "file" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadMode("file")}
              >
                Upload File
              </Button>
              <Button
                type="button"
                variant={uploadMode === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setUploadMode("url")}
              >
                Provide URL
              </Button>
            </div>
          </div>

          {/* PRD File Upload */}
          {uploadMode === "file" && (
            <div className="space-y-2">
              <Label htmlFor="prdFile">PRD Document</Label>
              <Input
                id="prdFile"
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md"
                onChange={(e) => setPrdFile(e.target.files?.[0] || null)}
              />
              {prdFile && (
                <p className="text-xs text-muted-foreground">
                  Selected: {prdFile.name}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Upload PDF, DOC, DOCX, TXT, or MD file
              </p>
            </div>
          )}

          {/* PRD URL */}
          {uploadMode === "url" && (
            <form.Field name="prdUrl">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>PRD URL</Label>
                  <Input
                    id={field.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="https://example.com/prd"
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-xs text-destructive">
                      {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            </form.Field>
          )}

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="startDate">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Start Date</Label>
                  <Input
                    id={field.name}
                    type="datetime-local"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="endDate">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>End Date</Label>
                  <Input
                    id={field.name}
                    type="datetime-local"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </div>
              )}
            </form.Field>
          </div>

          {/* Is Timed Toggle */}
          <form.Field name="isTimed">
            {(field) => (
              <div className="flex items-center gap-2">
                <Switch
                  id={field.name}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(!!checked)}
                />
                <Label htmlFor={field.name} className="cursor-pointer">
                  Enable Time Limit
                </Label>
              </div>
            )}
          </form.Field>

          {/* Form Actions */}
          <form.Subscribe>
            {(state) => (
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={state.isSubmitting}>
                  {state.isSubmitting ? "Creating..." : "Create Contest"}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
