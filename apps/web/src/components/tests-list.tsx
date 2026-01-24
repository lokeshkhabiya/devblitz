"use client";

import type { Test, TestDifficulty } from "@/types/contest";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import TestDialog from "@/components/test-dialog";

interface TestsListProps {
  tests: Test[];
  isEditable: boolean;
  chapterId: string;
  onTestUpdate?: (chapterId: string, tests: Test[]) => void;
}

function getDifficultyVariant(difficulty: TestDifficulty): "default" | "warning" | "destructive" {
  switch (difficulty) {
    case "EASY":
      return "default";
    case "MEDIUM":
      return "warning";
    case "HARD":
      return "destructive";
    default:
      return "default";
  }
}

export default function TestsList({
  tests: initialTests,
  isEditable,
  chapterId,
  onTestUpdate,
}: TestsListProps) {
  const [tests, setTests] = useState<Test[]>(initialTests);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [testDialogMode, setTestDialogMode] = useState<"create" | "edit">("create");
  const [editingTest, setEditingTest] = useState<Test | null>(null);

  // Sync local state with props
  useEffect(() => {
    setTests(initialTests);
  }, [initialTests]);

  const handleEdit = (test: Test) => {
    setEditingTest(test);
    setTestDialogMode("edit");
    setTestDialogOpen(true);
  };

  const handleDelete = (testId: string) => {
    if (!confirm("Are you sure you want to delete this test? This action cannot be undone.")) {
      return;
    }

    const updatedTests = tests.filter((t) => t.id !== testId);
    setTests(updatedTests);
    if (onTestUpdate) {
      onTestUpdate(chapterId, updatedTests);
    }
  };

  const handleAddTest = () => {
    setEditingTest(null);
    setTestDialogMode("create");
    setTestDialogOpen(true);
  };

  const handleTestDialogSuccess = (testData: {
    id: string;
    description: string;
    points: number;
    difficulty: TestDifficulty;
  }) => {
    if (testDialogMode === "create") {
      const newTest: Test = {
        id: testData.id,
        chapterId,
        description: testData.description,
        points: testData.points,
        difficulty: testData.difficulty,
        isLockedOnFail: false,
        unlockCost: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const updatedTests = [...tests, newTest];
      setTests(updatedTests);
      if (onTestUpdate) {
        onTestUpdate(chapterId, updatedTests);
      }
    } else {
      const updatedTests = tests.map((t) =>
        t.id === testData.id
          ? {
              ...t,
              description: testData.description,
              points: testData.points,
              difficulty: testData.difficulty,
            }
          : t
      );
      setTests(updatedTests);
      if (onTestUpdate) {
        onTestUpdate(chapterId, updatedTests);
      }
    }
  };

  return (
    <div className="mt-4">
      {isEditable && (
        <div className="mb-4 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAddTest}
          >
            <Plus className="mr-2" />
            Add Test
          </Button>
        </div>
      )}

      {!tests.length ? (
        <div className="py-8 text-center text-sm text-muted-foreground">
          No tests defined yet
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead>Points</TableHead>
              <TableHead>Difficulty</TableHead>
              {isEditable && <TableHead>Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {tests.map((test) => (
              <TableRow key={test.id}>
                <TableCell>
                  <div className="max-w-[90%] wrap-break-words whitespace-pre-line">
                    {test.description}
                  </div>
                </TableCell>
                <TableCell>{test.points}</TableCell>
                <TableCell>
                  <Badge variant={getDifficultyVariant(test.difficulty)}>
                    {test.difficulty}
                  </Badge>
                </TableCell>
                {isEditable && (
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEdit(test)}
                      >
                        <Edit2 />
                        <span className="sr-only">Edit test</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDelete(test.id)}
                      >
                        <Trash2 />
                        <span className="sr-only">Delete test</span>
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <TestDialog
        open={testDialogOpen}
        onOpenChange={setTestDialogOpen}
        test={editingTest}
        mode={testDialogMode}
        onSuccess={handleTestDialogSuccess}
      />
    </div>
  );
}
