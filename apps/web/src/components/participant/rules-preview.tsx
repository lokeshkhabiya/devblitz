"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FileText, AlertCircle } from "lucide-react";

interface RulesPreviewProps {
  rules: unknown;
}

export function RulesPreview({ rules }: RulesPreviewProps) {
  // Parse rules JSON
  let rulesArray: string[] = [];

  if (rules) {
    try {
      if (typeof rules === "string") {
        const parsed = JSON.parse(rules);
        rulesArray = Array.isArray(parsed) ? parsed : [parsed];
      } else if (Array.isArray(rules)) {
        rulesArray = rules;
      } else if (typeof rules === "object") {
        // If rules is an object, convert it to an array of strings
        rulesArray = Object.entries(rules).map(([key, value]) => `${key}: ${value}`);
      }
    } catch {
      rulesArray = ["Rules information unavailable"];
    }
  }

  if (rulesArray.length === 0) {
    rulesArray = ["No specific rules defined for this contest"];
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-5" />
          Contest Rules
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Important Notice */}
          <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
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
            {rulesArray.map((rule, index) => (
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
