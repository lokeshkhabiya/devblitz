import { headers } from "next/headers";
import { authClient } from "@/lib/auth-client";
import { redirect } from "next/navigation";
import LeaderboardView from "./leaderboard-view";

export default async function LeaderboardPage({
  params,
}: {
  params: Promise<{ contest_id: string }>;
}) {
  const session = await authClient.getSession({
    fetchOptions: {
      headers: await headers(),
    },
  });

  if (!session?.data?.user) {
    redirect("/login");
  }

  const { contest_id } = await params;

  return <LeaderboardView contestId={contest_id} session={session.data} />;
}
