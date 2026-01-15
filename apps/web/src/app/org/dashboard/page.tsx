import { headers } from "next/headers";

import { authClient } from "@/lib/auth-client";

import OrganizerDashboard from "./dashboard";

export default async function OrganizerDashboardPage() {
  const session = await authClient.getSession({
    fetchOptions: {
      headers: await headers(),
    },
  });

  if (!session?.data?.user) {
    return null;
  }

  return <OrganizerDashboard session={session.data} />;
}
