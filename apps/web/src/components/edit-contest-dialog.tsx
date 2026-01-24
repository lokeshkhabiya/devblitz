"use client";

import { useForm } from "@tanstack/react-form";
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
import { apiClient } from "@/lib/api-client";
import type { Contest } from "@/types/contest";

interface EditContestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contest: Contest;
  onSuccess: () => void;
}

const contestSchema = z.object({
  name: z.string().min(1, "Contest name is required"),
  description: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isTimed: z.boolean(),
});

export default function EditContestDialog({
  open,
  onOpenChange,
  contest,
  onSuccess,
}: EditContestDialogProps) {
  const form = useForm({
    defaultValues: {
      name: contest.name,
      description: contest.description || "",
      startDate: contest.startDate
        ? new Date(contest.startDate).toISOString().slice(0, 16)
        : "",
      endDate: contest.endDate
        ? new Date(contest.endDate).toISOString().slice(0, 16)
        : "",
      isTimed: contest.isTimed,
    },
    onSubmit: async ({ value }) => {
      try {
        // Validate dates
        if (value.startDate && value.endDate) {
          const startDate = new Date(value.startDate);
          const endDate = new Date(value.endDate);
          const now = new Date();

          if (startDate > endDate) {
            toast.error("Start date must be before end date");
            return;
          }

          if (startDate < now) {
            toast.error("Start date must be in the future");
            return;
          }
        }

        const payload: any = {
          name: value.name,
          description: value.description || undefined,
          isTimed: value.isTimed.toString(),
        };

        if (value.startDate) {
          payload.startDate = new Date(value.startDate).toISOString();
        }
        if (value.endDate) {
          payload.endDate = new Date(value.endDate).toISOString();
        }

        await apiClient(`/api/contest/${contest.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        toast.success("Contest updated successfully");
        onOpenChange(false);
        onSuccess();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to update contest"
        );
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>Edit Contest Details</DialogTitle>
        <DialogDescription>
          Update the contest information below.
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
                <Label htmlFor={field.name}>Description</Label>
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
                  {state.isSubmitting ? "Updating..." : "Update Contest"}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
