import { headers } from "next/headers";

import { authClient } from "@/lib/auth-client";
import type { Contest } from "@/types/contest";

import OrganizerDashboard from "./dashboard";
import { listContests } from "@/api/operations/contest-apis";

export default async function OrganizerDashboardPage() {
  const requestHeaders = await headers();

  const session = await authClient.getSession({
    fetchOptions: {
      headers: requestHeaders,
    },
  });

  if (!session?.data?.user) {
    return null;
  }

  // Fetch contests for the organizer
  let contests: Contest[] = [];
  try {
    const contestsResponse = await listContests({
      requestHeaders,
    });

    contests = contestsResponse?.data?.contests ?? [];
  } catch (error) {
    console.error("Failed to fetch contests:", error);
  }

  return <OrganizerDashboard session={session.data} contests={contests} />;
}
