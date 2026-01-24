import { headers } from "next/headers";
import { authClient } from "@/lib/auth-client";
import { redirect } from "next/navigation";
import ChapterWorkspace from "./chapter-workspace";

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ contest_id: string; chapter_uuid: string }>;
}) {
  const session = await authClient.getSession({
    fetchOptions: {
      headers: await headers(),
    },
  });

  if (!session?.data?.user) {
    redirect("/login");
  }

  const { contest_id, chapter_uuid } = await params;

  return (
    <ChapterWorkspace
      contestId={contest_id}
      chapterUuid={chapter_uuid}
      session={session.data}
    />
  );
}
