import { apiConnector } from "@/lib/api-connector";

const handleResponse = async (response: any) => {
	if (!response?.data) {
		throw new Error("API request failed");
	}

	if (response.data.success) {
		return response.data;
	}

	throw new Error(
		response.data.message || response.data.error || "Request failed"
	);
};

export const getOrganizerDashboardStats = async () => {
	const response = await apiConnector(
		"GET",
		"/api/contest/organizer/dashboard-stats",
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getLiveContestStats = async (contestId: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/live-stats`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};
