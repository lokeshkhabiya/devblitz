import { headers } from "next/headers";

import { authClient } from "@/lib/auth-client";

import ParticipantDashboard from "./dashboard";

export default async function ParticipantDashboardPage() {
  const session = await authClient.getSession({
    fetchOptions: {
      headers: await headers(),
    },
  });

  if (!session?.data?.user) {
    return null;
  }

  return <ParticipantDashboard session={session.data} />;
}
