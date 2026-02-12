import { headers } from "next/headers";
import { authClient } from "@/lib/auth-client";
import CreateContest from "./create-contest";

export default async function CreateContestPage() {
	const requestHeaders = await headers();

	const session = await authClient.getSession({
		fetchOptions: {
			headers: requestHeaders,
		},
	});

	if (!session?.data?.user) {
		return null;
	}

	return <CreateContest />;
}
