import { StructuredDescriptionSchema } from "./schemas";

export function serializeChapterDescription(description: unknown): string {
    if (description === null || description === undefined) {
        return "";
    }
    if (typeof description === "string") {
        return description;
    }
    if (typeof description === "object" && "blocks" in description) {
        const parsed = StructuredDescriptionSchema.safeParse(description);
        if (parsed.success) {
            return JSON.stringify(parsed.data);
        }
    }
    return String(description);
}

export function flattenChapterDescriptionForPrompt(description: string | null | undefined): string {
    if (description == null || description === "") return "";
    const trimmed = description.trim();
    if (trimmed === "" || trimmed[0] !== "{") return description;
    try {
        const parsed = JSON.parse(description) as unknown;
        const result = StructuredDescriptionSchema.safeParse(parsed);
        if (!result.success) return description;
        const lines: string[] = [];
        for (const block of result.data.blocks) {
            switch (block.type) {
                case "heading":
                    lines.push(`${"#".repeat(block.level ?? 1)} ${block.text ?? ""}`);
                    break;
                case "paragraph":
                    lines.push(block.text ?? "");
                    break;
                case "list":
                    for (const item of block.items ?? []) {
                        lines.push(block.ordered ? `- ${item}` : `• ${item}`);
                    }
                    break;
                case "code":
                    lines.push("```" + (block.language ?? "") + "\n" + (block.code ?? "") + "\n```");
                    break;
            }
        }
        return lines.join("\n\n");
    } catch {
        return description;
    }
}
