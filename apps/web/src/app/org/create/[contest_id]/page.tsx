import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Contest } from "@/types/contest";
import { env } from "@devblitz-v1/env/web";
import ContestDetailClient from "./contest-detail";

interface PageProps {
  params: Promise<{ contest_id: string }>;
}

export default async function ContestDetailPage({ params }: PageProps) {
  const { contest_id } = await params;

  // Fetch contest with chapters and tests
  try {
    const response = await fetch(
      `${env.NEXT_PUBLIC_SERVER_URL}/api/contest/${contest_id}`,
      {
        headers: {
          Cookie: (await headers()).get("cookie") || "",
        },
        credentials: "include",
        cache: "no-store",
      }
    );

    if (!response.ok) {
      notFound();
    }

    const { data: contest } = await response.json();

    return <ContestDetailClient contest={contest as Contest} />;
  } catch (error) {
    console.error("Failed to fetch contest:", error);
    notFound();
  }
}
