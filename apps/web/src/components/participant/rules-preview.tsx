"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FileText, AlertCircle } from "lucide-react";

interface RulesPreviewProps {
  rules: unknown;
}

interface StructuredRules {
  coreRules?: string[];
  techStack?: string[];
  userRoles?: { role?: string; description?: string }[];
  contestOverview?: {
    name?: string;
    objective?: string;
    description?: string;
  };
}

function isStructuredRules(rules: unknown): rules is StructuredRules {
  if (!rules || typeof rules !== "object") return false;
  const o = rules as Record<string, unknown>;
  return (
    Array.isArray(o.coreRules) ||
    Array.isArray(o.techStack) ||
    Array.isArray(o.userRoles) ||
    o.contestOverview != null
  );
}

function getPreviewRules(rules: unknown): string[] {
  if (!rules) return [];

  // If rules is a JSON string, try parsing it first
  let value: unknown = rules;
  if (typeof rules === "string") {
    try {
      value = JSON.parse(rules);
    } catch {
      return [rules];
    }
  }

  // Handle structured contest rules shape
  if (isStructuredRules(value)) {
    const structured = value as StructuredRules;
    const items: string[] = [];

    if (structured.contestOverview?.objective) {
      items.push(structured.contestOverview.objective);
    }

    if (structured.techStack && structured.techStack.length > 0) {
      items.push(`Tech stack: ${structured.techStack.join(", ")}`);
    }

    if (structured.coreRules && structured.coreRules.length > 0) {
      const maxCoreRules = 5;
      items.push(...structured.coreRules.slice(0, maxCoreRules));
      if (structured.coreRules.length > maxCoreRules) {
        items.push(
          `...and ${structured.coreRules.length - maxCoreRules} more core rules. Open full rules to read everything.`
        );
      }
    }

    if (structured.userRoles && structured.userRoles.length > 0) {
      structured.userRoles.forEach((role) => {
        if (role.role || role.description) {
          items.push(
            `${role.role ?? "Role"}: ${
              role.description ?? "Refer to full rules for details."
            }`
          );
        }
      });
    }

    return items;
  }

  // Generic fallbacks
  if (Array.isArray(value)) {
    return value.map((item) =>
      typeof item === "string" ? item : JSON.stringify(item)
    );
  }

  if (typeof value === "object" && value !== null) {
    return Object.entries(value).map(([key, val]) => {
      const printable =
        typeof val === "string" ? val : JSON.stringify(val, null, 0);
      return `${key}: ${printable}`;
    });
  }

  return [String(value)];
}

export function RulesPreview({ rules }: RulesPreviewProps) {
  const rulesArray = getPreviewRules(rules);

  const finalRulesArray =
    rulesArray.length === 0
      ? ["No specific rules defined for this contest"]
      : rulesArray;

  return (
    <Card className="rounded-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-5" />
          Contest Rules
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Important Notice */}
          <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-none">
            <AlertCircle className="size-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-600 dark:text-blue-500 mb-1">
                Important
              </p>
              <p className="text-xs text-blue-600/80 dark:text-blue-500/80">
                Please read and understand all rules before joining the contest.
              </p>
            </div>
          </div>

          {/* Rules List */}
          <div className="space-y-3">
            {finalRulesArray.map((rule, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold">
                  {index + 1}
                </div>
                <p className="text-sm text-muted-foreground flex-1 pt-0.5">
                  {typeof rule === "string" ? rule : JSON.stringify(rule)}
                </p>
              </div>
            ))}
          </div>

          {/* Additional Info */}
          <div className="pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2">General Guidelines:</h4>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              <li>Complete chapters in sequential order</li>
              <li>Achieve 80% pass rate to unlock next chapter</li>
              <li>Unlock failed tests costs 5 points each</li>
              <li>Multiple submissions allowed per chapter</li>
              <li>Leaderboard updates in real-time</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
