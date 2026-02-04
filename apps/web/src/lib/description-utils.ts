import type { StructuredDescription } from "@/types/contest";

export function parseStructuredDescription(
  description: string | null | undefined
): StructuredDescription | null {
  if (description == null || description === "") return null;
  const trimmed = description.trim();
  if (trimmed === "") return null;
  if (trimmed[0] !== "{") return null;
  try {
    const parsed = JSON.parse(description as string) as unknown;
    if (
      parsed &&
      typeof parsed === "object" &&
      "blocks" in parsed &&
      Array.isArray((parsed as StructuredDescription).blocks)
    ) {
      return parsed as StructuredDescription;
    }
  } catch {
    return null;
  }
  return null;
}
