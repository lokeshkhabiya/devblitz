import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { authClient } from "@/lib/auth-client";

import LiveContestView from "./live-contest-view";

export default async function LiveContestPage({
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

  return <LiveContestView contestId={contest_id} session={session.data} />;
}
