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

export const getDashboardStats = async () => {
	const response = await apiConnector(
		"GET",
		"/api/participant/stats",
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getRecentSubmissions = async () => {
	const response = await apiConnector(
		"GET",
		"/api/participant/recent-submissions",
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getLeaderboardPreview = async () => {
	const response = await apiConnector(
		"GET",
		"/api/participant/leaderboard-preview",
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getSubmissions = async () => {
	const response = await apiConnector(
		"GET",
		"/api/participant/submissions",
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};
