import { apiConnector, extractAuthHeaders } from "@/lib/api-connector";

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

export const listContests = async (options?: {
	headers?: HeadersInit;
	requestHeaders?: HeadersInit;
	search?: string;
	status?: string;
	sortBy?: "latest" | "name" | "popularity" | "date" | "a-z";
}) => {
	// Build headers (for server-side usage)
	const headers: Record<string, string> = {};
	if (options?.requestHeaders) {
		Object.assign(headers, extractAuthHeaders(options.requestHeaders));
	}
	if (options?.headers) {
		Object.assign(headers, options.headers as Record<string, string>);
	}

	// Build query string
	const queryParams = new URLSearchParams();
	if (options?.search) {
		queryParams.append("search", options.search);
	}
	if (options?.status) {
		queryParams.append("status", options.status);
	}
	if (options?.sortBy) {
		queryParams.append("sortBy", options.sortBy);
	}

	const queryString = queryParams.toString();
	const url = `/api/contest/list${queryString ? `?${queryString}` : ""}`;

	const response = await apiConnector(
		"GET",
		url,
		null,
		Object.keys(headers).length > 0 ? headers : null,
		null,
		null
	);
	return handleResponse(response);
};

export const getContest = async (contestId: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const createContest = async (formData: FormData) => {
	const response = await apiConnector(
		"POST",
		"/api/contest/create",
		formData,
		{},
		null,
		null
	);
	return handleResponse(response);
};

export const updateContest = async (contestId: string, payload: any) => {
	const response = await apiConnector(
		"PUT",
		`/api/contest/${contestId}`,
		payload,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const deleteContest = async (contestId: string) => {
	const response = await apiConnector(
		"DELETE",
		`/api/contest/${contestId}`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const publishContest = async (contestId: string) => {
	const response = await apiConnector(
		"POST",
		`/api/contest/${contestId}/publish`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getPublishStatus = async (contestId: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/publish-status`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getCreationStatus = async (contestId: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/creation-status`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const retryPublish = async (contestId: string) => {
	const response = await apiConnector(
		"POST",
		`/api/contest/${contestId}/retry-publish`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const joinContest = async (contestId: string) => {
	const response = await apiConnector(
		"POST",
		`/api/contest/${contestId}/join`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getParticipantStatus = async (contestId: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/participant-status`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getChapter = async (contestId: string, chapterUuid: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/chapters/${chapterUuid}`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const submitChapterResults = async (
	chapterUuid: string,
	results: any
) => {
	const response = await apiConnector(
		"POST",
		`/api/contest/chapters/${chapterUuid}/submit`,
		results,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getChapterTestFile = async (chapterUuid: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/chapters/${chapterUuid}/test-file`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const unlockTest = async (chapterUuid: string, testId: string) => {
	const response = await apiConnector(
		"POST",
		`/api/contest/chapters/${chapterUuid}/unlock-test/${testId}`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getChapterSubmissionHistory = async (chapterUuid: string) => {
	const response = await apiConnector(
		"GET",
		`/api/contest/chapters/${chapterUuid}/history`,
		null,
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const cancelContest = async (contestId: string) => {
	const response = await apiConnector(
		"PUT",
		`/api/contest/${contestId}`,
		{ status: "CANCELLED" },
		null,
		null,
		null
	);
	return handleResponse(response);
};

export const getLeaderboard = async (
	contestId: string,
	params?: { page?: number; limit?: number; around_me?: boolean }
) => {
	const queryParams = params || null;
	const response = await apiConnector(
		"GET",
		`/api/contest/${contestId}/leaderboard`,
		null,
		null,
		queryParams,
		null
	);
	return handleResponse(response);
};
