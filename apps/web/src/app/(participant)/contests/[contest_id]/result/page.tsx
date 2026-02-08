import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { authClient } from "@/lib/auth-client";

import ContestResults from "./contest-results";

export default async function ContestResultPage({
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

  return <ContestResults contestId={contest_id} session={session.data} />;
}
