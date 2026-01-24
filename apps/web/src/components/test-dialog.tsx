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
import type { Test, TestDifficulty } from "@/types/contest";

interface TestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  test?: Test | null;
  mode: "create" | "edit";
  onSuccess: (testData: {
    id: string;
    description: string;
    points: number;
    difficulty: TestDifficulty;
  }) => void;
}

export default function TestDialog({
  open,
  onOpenChange,
  test,
  mode,
  onSuccess,
}: TestDialogProps) {
  const form = useForm({
    defaultValues: {
      description: test?.description || "",
      points: test?.points || 10,
      difficulty: (test?.difficulty || "EASY") as TestDifficulty,
    },
    onSubmit: async ({ value }) => {
      try {
        // Validate
        if (!value.description.trim()) {
          toast.error("Test description is required");
          return;
        }

        if (value.points <= 0) {
          toast.error("Points must be greater than 0");
          return;
        }

        const testData = {
          id: test?.id || `temp-${Date.now()}-${Math.random()}`,
          description: value.description.trim(),
          points: value.points,
          difficulty: value.difficulty,
        };

        onSuccess(testData);
        onOpenChange(false);
        form.reset();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to save test"
        );
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>
          {mode === "create" ? "Add New Test" : "Edit Test"}
        </DialogTitle>
        <DialogDescription>
          {mode === "create"
            ? "Fill in the details to add a new test case."
            : "Update the test case information below."}
        </DialogDescription>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4 mt-4"
        >
          {/* Test Description */}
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
                  placeholder="Describe what this test case validates"
                />
                {field.state.meta.errors.length > 0 && (
                  <p className="text-xs text-destructive">
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {/* Points and Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="points">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>
                    Points <span className="text-destructive">*</span>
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

            <form.Field name="difficulty">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>
                    Difficulty <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id={field.name}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(e.target.value as TestDifficulty)
                    }
                    onBlur={field.handleBlur}
                    className="w-full h-8 px-2.5 py-1 text-xs border border-border rounded-none bg-background focus:outline-none focus:ring-2 focus:ring-ring dark:bg-input/30 dark:border-input"
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                  </select>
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
                    ? "Add Test"
                    : "Update Test"}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
