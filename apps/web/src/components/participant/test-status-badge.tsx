"use client";

import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Lock, Circle } from "lucide-react";
import type { TestCaseResult } from "@/types/participant";

interface TestStatusBadgeProps {
  status: TestCaseResult["status"];
}

export function TestStatusBadge({ status }: TestStatusBadgeProps) {
  switch (status) {
    case "passed":
      return (
        <Badge
          variant="outline"
          className="bg-green-500/10 text-green-500 border-green-500/20"
        >
          <CheckCircle className="mr-1 size-3" />
          Passed
        </Badge>
      );

    case "failed-locked":
      return (
        <Badge
          variant="outline"
          className="bg-red-500/10 text-red-500 border-red-500/20"
        >
          <Lock className="mr-1 size-3" />
          Failed (Locked)
        </Badge>
      );

    case "failed-unlocked":
      return (
        <Badge
          variant="outline"
          className="bg-red-500/10 text-red-500 border-red-500/20"
        >
          <XCircle className="mr-1 size-3" />
          Failed
        </Badge>
      );

    case "not-attempted":
    default:
      return (
        <Badge
          variant="outline"
          className="bg-gray-500/10 text-gray-500 border-gray-500/20"
        >
          <Circle className="mr-1 size-3" />
          Not Attempted
        </Badge>
      );
  }
}
