import { headers } from "next/headers";
import { authClient } from "@/lib/auth-client";
import SettingsPage from "@/components/settings-page";

export default async function ParticipantSettingsPage() {
	const requestHeaders = await headers();

	const session = await authClient.getSession({
		fetchOptions: {
			headers: requestHeaders,
		},
	});

	if (!session?.data?.user) {
		return null;
	}

	return <SettingsPage variant="participant" />;
}
