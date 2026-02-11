"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { parseStructuredDescription } from "@/lib/description-utils";
import type { DescriptionBlock } from "@/types/contest";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";

function renderBlock(block: DescriptionBlock, index: number) {
	switch (block.type) {
		case "heading": {
			const level = block.level ?? 1;
			const Tag = `h${level}` as "h1" | "h2" | "h3";
			return (
				<Tag
					key={index}
					className={cn(
						"font-semibold text-foreground mt-4 first:mt-0",
						level === 1 && "text-lg",
						level === 2 && "text-base",
						level === 3 && "text-sm"
					)}
				>
					{block.text ?? ""}
				</Tag>
			);
		}
		case "paragraph":
			return (
				<p key={index} className="text-muted-foreground text-sm leading-relaxed mt-2">
					{block.text ?? ""}
				</p>
			);
		case "list": {
			const items = block.items ?? [];
			const ListTag = block.ordered ? "ol" : "ul";
			const listClass = block.ordered
				? "list-decimal list-inside"
				: "list-disc list-inside";
			return (
				<ListTag
					key={index}
					className={cn("text-muted-foreground text-sm space-y-1 mt-2 pl-4", listClass)}
				>
					{items.map((item, i) => (
						<li key={i}>{item}</li>
					))}
				</ListTag>
			);
		}
		case "code":
			return (
				<pre
					key={index}
					className="mt-2 p-3 rounded-none bg-muted text-xs font-mono overflow-x-auto border border-border"
				>
					<code>{block.code ?? ""}</code>
				</pre>
			);
		default:
			return null;
	}
}

const COLLAPSED_MAX_HEIGHT = "18rem";

interface ChapterDescriptionViewProps {
	description: string | null | undefined;
	className?: string;
	compact?: boolean;
	collapsible?: boolean;
}

export function ChapterDescriptionView({
	description,
	className,
	compact = false,
	collapsible = false,
}: ChapterDescriptionViewProps) {
	const [isExpanded, setIsExpanded] = useState(false);
	const structured = parseStructuredDescription(description);

	if (structured?.blocks?.length) {
		const content = (
			<div className="space-y-0">
				{structured.blocks.map((block, i) => renderBlock(block, i))}
			</div>
		);

		if (collapsible) {
			return (
				<div className={cn("space-y-0", className)}>
					<div
						className={cn(
							"relative overflow-hidden transition-[max-height] duration-200 ease-out",
							!isExpanded && "max-h-72"
						)}
						style={!isExpanded ? { maxHeight: COLLAPSED_MAX_HEIGHT } : undefined}
					>
						{content}
						{!isExpanded && (
							<div
								className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent pointer-events-none"
								aria-hidden
							/>
						)}
					</div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="mt-1 h-8 px-0 text-primary hover:text-primary hover:bg-transparent"
						onClick={() => setIsExpanded((e) => !e)}
					>
						{isExpanded ? (
							<>
								<ChevronUp className="mr-1 size-4" />
								Show less
							</>
						) : (
							<>
								<ChevronDown className="mr-1 size-4" />
								Read more
							</>
						)}
					</Button>
				</div>
			);
		}

		return (
			<div className={cn("space-y-0", className)}>
				{content}
			</div>
		);
	}

	const raw = (description ?? "").trim();
	if (!raw) return null;

	if (collapsible) {
		return (
			<div className={cn("space-y-0", className)}>
				<div
					className={cn(
						"overflow-hidden transition-[max-height] duration-200 ease-out",
						!isExpanded && "max-h-72"
					)}
					style={!isExpanded ? { maxHeight: COLLAPSED_MAX_HEIGHT } : undefined}
				>
					<p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap">
						{raw}
					</p>
				</div>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="mt-1 h-8 px-0 text-primary hover:text-primary hover:bg-transparent"
					onClick={() => setIsExpanded((e) => !e)}
				>
					{isExpanded ? (
						<>
							<ChevronUp className="mr-1 size-4" />
							Show less
						</>
					) : (
						<>
							<ChevronDown className="mr-1 size-4" />
							Read more
						</>
					)}
				</Button>
			</div>
		);
	}

	return (
		<p
			className={cn(
				"text-muted-foreground text-sm",
				compact && "line-clamp-2",
				className
			)}
		>
			{raw}
		</p>
	);
}
