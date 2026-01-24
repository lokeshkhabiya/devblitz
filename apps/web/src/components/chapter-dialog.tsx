"use client";

import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Chapter } from "@/types/contest";

interface ChapterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chapter?: Chapter | null;
  mode: "create" | "edit";
  maxOrder: number;
  onSuccess: (chapterData: {
    id: string;
    name: string;
    description: string;
    order: number;
    totalTests: number;
    minPassThreshold: number;
    tests: Array<{ id: string; description: string; points: number; difficulty: "EASY" | "MEDIUM" | "HARD" }>;
  }) => void;
}

export default function ChapterDialog({
  open,
  onOpenChange,
  chapter,
  mode,
  maxOrder,
  onSuccess,
}: ChapterDialogProps) {
  const form = useForm({
    defaultValues: {
      name: chapter?.name || "",
      description: chapter?.description || "",
      order: chapter?.order || maxOrder + 1,
      totalTests: chapter?.totalTests || 0,
      minPassThreshold: chapter?.minPassThreshold || 8,
    },
    onSubmit: async ({ value }) => {
      try {
        // Validate
        if (!value.name.trim()) {
          toast.error("Chapter name is required");
          return;
        }

        if (value.order < 1) {
          toast.error("Order must be at least 1");
          return;
        }

        if (value.minPassThreshold < 0 || value.minPassThreshold > 10) {
          toast.error("Pass threshold must be between 0 and 10");
          return;
        }

        if (value.totalTests < 0) {
          toast.error("Total tests cannot be negative");
          return;
        }

        const chapterData = {
          id: chapter?.id || `temp-${Date.now()}-${Math.random()}`,
          name: value.name.trim(),
          description: value.description.trim(),
          order: value.order,
          totalTests: value.totalTests,
          minPassThreshold: value.minPassThreshold,
          tests: chapter?.tests?.map(t => ({
            id: t.id,
            description: t.description,
            points: t.points,
            difficulty: t.difficulty,
          })) || [],
        };

        onSuccess(chapterData);
        onOpenChange(false);
        form.reset();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to save chapter"
        );
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>
          {mode === "create" ? "Add New Chapter" : "Edit Chapter"}
        </DialogTitle>
        <DialogDescription>
          {mode === "create"
            ? "Fill in the details to add a new chapter."
            : "Update the chapter information below."}
        </DialogDescription>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4 mt-4"
        >
          {/* Chapter Name */}
          <form.Field name="name">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>
                  Chapter Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="e.g., User Authentication"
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
                <Label htmlFor={field.name}>Description</Label>
                <textarea
                  id={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  className="w-full min-h-[100px] p-2 text-xs border border-border rounded-none bg-background focus:outline-none focus:ring-2 focus:ring-ring dark:bg-input/30 dark:border-input"
                  placeholder="Brief description of the chapter"
                />
                {field.state.meta.errors.length > 0 && (
                  <p className="text-xs text-destructive">
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {/* Order and Thresholds */}
          <div className="grid grid-cols-3 gap-4">
            <form.Field name="order">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>
                    Order <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={field.name}
                    type="number"
                    min={1}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(parseInt(e.target.value) || 1)
                    }
                    onBlur={field.handleBlur}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-xs text-destructive">
                      {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field name="totalTests">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Total Tests</Label>
                  <Input
                    id={field.name}
                    type="number"
                    min={0}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(parseInt(e.target.value) || 0)
                    }
                    onBlur={field.handleBlur}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-xs text-destructive">
                      {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field name="minPassThreshold">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>
                    Pass Threshold (0-10) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={field.name}
                    type="number"
                    min={0}
                    max={10}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(parseInt(e.target.value) || 0)
                    }
                    onBlur={field.handleBlur}
                  />
                  <p className="text-xs text-muted-foreground">
                    {field.state.value * 10}% required to pass
                  </p>
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-xs text-destructive">
                      {field.state.meta.errors[0]}
                    </p>
                  )}
                </div>
              )}
            </form.Field>
          </div>

          {/* Form Actions */}
          <form.Subscribe>
            {(state) => (
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    form.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={state.isSubmitting}>
                  {state.isSubmitting
                    ? "Saving..."
                    : mode === "create"
                    ? "Add Chapter"
                    : "Update Chapter"}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
