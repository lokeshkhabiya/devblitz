import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Contest } from "@/types/contest";
import { apiClient } from "@/lib/api-client";
import { extractAuthHeaders } from "@/lib/api-connector";
import ContestDetailClient from "./contest-detail";

interface PageProps {
	params: Promise<{ contest_id: string }>;
}

export default async function ContestDetailPage({ params }: PageProps) {
	const { contest_id } = await params;

	try {
		const authHeaders = extractAuthHeaders(await headers());
		const response = await apiClient<Contest>(`/api/contest/${contest_id}`, {
			headers: authHeaders,
		});

		if (!response.data) notFound();

		return <ContestDetailClient contest={response.data as Contest} />;
	} catch (error) {
		console.error("Failed to fetch contest:", error);
		notFound();
	}
}
