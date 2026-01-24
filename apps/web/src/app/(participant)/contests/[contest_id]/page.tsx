import { headers } from "next/headers";
import { authClient } from "@/lib/auth-client";
import { redirect } from "next/navigation";
import ContestDetail from "./contest-detail";

export default async function ContestDetailPage({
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

  return <ContestDetail contestId={contest_id} session={session.data} />;
}
