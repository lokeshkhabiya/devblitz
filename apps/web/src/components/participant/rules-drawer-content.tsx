"use client";

import {
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  FileText,
  AlertCircle,
  X,
  ListOrdered,
  Cpu,
  Users,
  Hash,
  Globe,
  Code2,
  BookOpen,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface RulesDrawerContentProps {
  rules: unknown;
}

/** Structured contest rulesJson shape (from chapter/contest API) */
interface StructuredRules {
  coreRules?: string[];
  techStack?: string[];
  userRoles?: { role?: string; description?: string }[];
  statusCodes?: { code?: number; name?: string; description?: string }[];
  apiEndpoints?: {
    path?: string;
    method?: string;
    roles?: string[];
    description?: string;
    request?: { example?: string | null };
    response?: { success?: string; errors?: string[] };
  }[];
  contestOverview?: {
    name?: string;
    objective?: string;
    description?: string;
  };
  responseFormats?: {
    success?: { example?: string };
    error?: { example?: string };
  };
  errorMessageFormat?: string;
  schemaExpectations?: {
    model?: string;
    fields?: { name?: string; type?: string; constraints?: string }[];
  }[];
}

function isStructuredRules(rules: unknown): rules is StructuredRules {
  if (!rules || typeof rules !== "object") return false;
  const o = rules as Record<string, unknown>;
  return (
    Array.isArray(o.coreRules) ||
    o.contestOverview != null ||
    Array.isArray(o.apiEndpoints) ||
    Array.isArray(o.userRoles)
  );
}

function parseRulesFallback(rules: unknown): string[] {
  let rulesArray: string[] = [];
  if (rules) {
    try {
      if (typeof rules === "string") {
        const parsed = JSON.parse(rules);
        rulesArray = Array.isArray(parsed) ? parsed : [parsed];
      } else if (Array.isArray(rules)) {
        rulesArray = rules;
      } else if (typeof rules === "object" && rules !== null) {
        rulesArray = Object.entries(rules).map(
          ([key, value]) => `${key}: ${value}`
        );
      }
    } catch {
      rulesArray = ["Rules information unavailable"];
    }
  }
  if (rulesArray.length === 0) {
    rulesArray = ["No specific rules defined for this contest"];
  }
  return rulesArray;
}

function Section({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mb-6", className)}>
      <h4 className="flex items-center gap-2 font-semibold text-sm text-foreground mb-3">
        <Icon className="size-4 text-primary shrink-0" />
        {title}
      </h4>
      {children}
    </section>
  );
}

export function RulesDrawerContent({ rules }: RulesDrawerContentProps) {
  const structured = isStructuredRules(rules) ? (rules as StructuredRules) : null;
  const fallbackList = parseRulesFallback(rules);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <DrawerHeader className="shrink-0 border-b border-border pb-4">
        <div className="flex items-center justify-between gap-2 pr-8">
          <DrawerTitle className="flex items-center gap-2 text-base">
            <div className="flex items-center justify-center size-9 rounded-none bg-primary/10 text-primary">
              <FileText className="size-5" />
            </div>
            Contest Rules
          </DrawerTitle>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" className="absolute right-2 top-2">
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </Button>
          </DrawerClose>
        </div>
      </DrawerHeader>

      <div className="flex-1 min-h-0 overflow-auto p-4 pt-2">
        <div className="flex items-start gap-3 p-4 rounded-none border mb-6 bg-primary/5 border-primary/20">
          <AlertCircle className="size-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground mb-1">Important</p>
            <p className="text-xs text-muted-foreground">
              Please read and understand all rules before participating.
            </p>
          </div>
        </div>

        {structured ? (
          <>
            {/* Contest Overview */}
            {structured.contestOverview && (
              <Section title="Contest Overview" icon={BookOpen}>
                <div className="space-y-2 text-sm text-muted-foreground">
                  {structured.contestOverview.name && (
                    <p className="font-medium text-foreground">
                      {structured.contestOverview.name}
                    </p>
                  )}
                  {structured.contestOverview.objective && (
                    <p className="leading-relaxed">
                      {structured.contestOverview.objective}
                    </p>
                  )}
                  {structured.contestOverview.description && (
                    <p className="leading-relaxed">
                      {structured.contestOverview.description}
                    </p>
                  )}
                </div>
              </Section>
            )}

            {/* Core Rules */}
            {structured.coreRules && structured.coreRules.length > 0 && (
              <Section title="Core Rules" icon={ListOrdered}>
                <ul className="space-y-2">
                  {structured.coreRules.map((rule, i) => (
                    <li
                      key={i}
                      className="flex gap-2 text-sm text-muted-foreground leading-relaxed"
                    >
                      <span className="shrink-0 size-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold">
                        {i + 1}
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Tech Stack */}
            {structured.techStack && structured.techStack.length > 0 && (
              <Section title="Tech Stack" icon={Cpu}>
                <div className="flex flex-wrap gap-2">
                  {structured.techStack.map((tech, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-none bg-muted text-xs font-medium text-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </Section>
            )}

            {/* User Roles */}
            {structured.userRoles && structured.userRoles.length > 0 && (
              <Section title="User Roles" icon={Users}>
                <div className="space-y-3">
                  {structured.userRoles.map((r, i) => (
                    <div
                      key={i}
                      className="rounded-none border border-border bg-muted/30 px-3 py-2"
                    >
                      <p className="font-medium text-sm text-foreground">
                        {r.role ?? "—"}
                      </p>
                      {r.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {r.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* Status Codes */}
            {structured.statusCodes && structured.statusCodes.length > 0 && (
              <Section title="Status Codes" icon={Hash}>
                <div className="rounded-none border border-border overflow-hidden">
                  <div className="divide-y divide-border">
                    {structured.statusCodes.map((s, i) => (
                      <div
                        key={i}
                        className="flex flex-col sm:flex-row sm:items-center gap-1 px-3 py-2 bg-muted/20"
                      >
                        <span className="font-mono text-xs font-semibold text-foreground shrink-0">
                          {s.code} {s.name}
                        </span>
                        {s.description && (
                          <span className="text-xs text-muted-foreground sm:ml-2">
                            {s.description}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Section>
            )}

            {/* API Endpoints (compact list) */}
            {structured.apiEndpoints && structured.apiEndpoints.length > 0 && (
              <Section title="API Endpoints" icon={Globe}>
                <div className="space-y-2">
                  {structured.apiEndpoints.map((ep, i) => (
                    <div
                      key={i}
                      className="rounded-none border border-border px-3 py-2 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {ep.method}
                        </span>
                        <span className="font-mono text-xs text-foreground break-all">
                          {ep.path}
                        </span>
                        {ep.roles && ep.roles.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            [{ep.roles.join(", ")}]
                          </span>
                        )}
                      </div>
                      {ep.description && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {ep.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* Response formats */}
            {structured.responseFormats && (
              <Section title="Response Formats" icon={Code2}>
                <div className="space-y-3 text-xs text-muted-foreground">
                  {structured.responseFormats.success?.example && (
                    <div>
                      <p className="font-medium text-foreground mb-1">Success</p>
                      <pre className="p-2 rounded bg-muted overflow-x-auto whitespace-pre-wrap break-all font-mono">
                        {structured.responseFormats.success.example}
                      </pre>
                    </div>
                  )}
                  {structured.responseFormats.error?.example && (
                    <div>
                      <p className="font-medium text-foreground mb-1">Error</p>
                      <pre className="p-2 rounded bg-muted overflow-x-auto whitespace-pre-wrap break-all font-mono">
                        {structured.responseFormats.error.example}
                      </pre>
                    </div>
                  )}
                </div>
              </Section>
            )}

            {/* Error message format */}
            {structured.errorMessageFormat && (
              <Section title="Error Message Format" icon={MessageSquare}>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {structured.errorMessageFormat}
                </p>
              </Section>
            )}

            {/* Schema expectations (summary) */}
            {structured.schemaExpectations &&
              structured.schemaExpectations.length > 0 && (
                <Section title="Schema Expectations" icon={BookOpen}>
                  <div className="space-y-3">
                    {structured.schemaExpectations.map((s, i) => (
                      <div
                        key={i}
                        className="rounded-none border border-border px-3 py-2"
                      >
                        <p className="font-medium text-sm text-foreground">
                          {s.model}
                        </p>
                        {s.fields && s.fields.length > 0 && (
                          <ul className="mt-1 text-xs text-muted-foreground space-y-0.5">
                            {s.fields.map((f, j) => (
                              <li key={j} className="flex gap-2">
                                <span className="font-mono shrink-0">
                                  {f.name}
                                </span>
                                <span>{f.type}</span>
                                {f.constraints && (
                                  <span className="truncate md:overflow-visible md:whitespace-normal md:break-words">
                                    — {f.constraints}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </Section>
            )}
          </>
        ) : (
          <>
            <div className="space-y-3">
              {fallbackList.map((rule, index) => (
                <div
                  key={index}
                  className="flex gap-3 rounded-none px-3 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="shrink-0 size-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold">
                    {index + 1}
                  </div>
                  <p className="text-sm text-muted-foreground flex-1 pt-0.5 leading-relaxed">
                    {typeof rule === "string" ? rule : JSON.stringify(rule)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-border">
              <h4 className="font-semibold text-sm mb-3 text-foreground">
                General guidelines
              </h4>
              <ul className="text-xs text-muted-foreground space-y-2 list-disc list-inside">
                <li>Complete chapters in sequential order</li>
                <li>Achieve 80% pass rate to unlock the next chapter</li>
                <li>Unlock failed tests costs 5 points each</li>
                <li>Multiple submissions allowed per chapter</li>
                <li>Leaderboard updates in real-time</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
