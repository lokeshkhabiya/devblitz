"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Terminal, Info, Copy, Check } from "lucide-react";
import { toast } from "sonner";

interface ChapterInstructionsProps {
  expectations: string | null;
  rules: unknown;
  chapterUuid: string;
}

export function ChapterInstructions({
  expectations,
  rules,
  chapterUuid,
}: ChapterInstructionsProps) {
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const copyToClipboard = (command: string, label: string) => {
    navigator.clipboard.writeText(command);
    setCopiedCommand(label);
    toast.success("Command copied to clipboard!");
    setTimeout(() => setCopiedCommand(null), 2000);
  };

  const commands = [
    {
      label: "run",
      description: "Run this chapter (download, test, and submit)",
      command: `devblitz run ${chapterUuid}`,
    },
    {
      label: "download",
      description: "Download and extract test files",
      command: `devblitz download ${chapterUuid}`,
    },
    {
      label: "test",
      description: "Run tests locally",
      command: `devblitz test ${chapterUuid}`,
    },
    {
      label: "submit",
      description: "Submit your results",
      command: `devblitz submit ${chapterUuid}`,
    },
  ];

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-5" />
          Instructions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Chapter Expectations */}
        {expectations && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Info className="size-4" />
              Chapter Expectations
            </h4>
            <div className="p-3 bg-muted/50 rounded-lg text-sm whitespace-pre-wrap">
              {expectations}
            </div>
          </div>
        )}

        {/* CLI Commands */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm flex items-center gap-2">
            <Terminal className="size-4" />
            CLI Commands
          </h4>
          <div className="space-y-2">
            {commands.map((cmd) => (
              <div key={cmd.label} className="p-3 bg-black/90 rounded-lg">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-xs text-gray-400"># {cmd.description}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-gray-400 hover:text-white"
                    onClick={() => copyToClipboard(cmd.command, cmd.label)}
                  >
                    {copiedCommand === cmd.label ? (
                      <Check className="size-3" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </Button>
                </div>
                <code className="text-sm text-green-400 font-mono">
                  {cmd.command}
                </code>
              </div>
            ))}
          </div>
        </div>

        {/* Important Notes */}
        <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <h4 className="font-semibold text-sm text-blue-600 dark:text-blue-500 mb-2">
            Important Notes
          </h4>
          <ul className="text-xs text-blue-600/80 dark:text-blue-500/80 space-y-1 list-disc list-inside">
            <li>Download test files before starting</li>
            <li>Run tests locally to see which ones pass/fail</li>
            <li>Locked tests won't show failure details until unlocked (costs 5 points)</li>
            <li>Submit results to update your score and leaderboard ranking</li>
            <li>You can submit multiple times to improve your score</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
