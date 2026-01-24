import { apiConnector } from "./api-connector";

interface ApiResponse<T> {
	success: boolean;
	data?: T;
	message?: string;
	error?: string;
}

type ApiClientOptions = {
	method?: string;
	headers?: Record<string, string>;
	body?: any;
	params?: Record<string, any>;
};

export async function apiClient<T>(
	endpoint: string,
	options?: ApiClientOptions
): Promise<ApiResponse<T>> {
	const method = options?.method?.toUpperCase() ?? "GET";
	const headers = options?.headers ?? null;
	const params = options?.params ?? null;

	let data = null;
	if (options?.body) {
		data =
			typeof options.body === "string"
				? JSON.parse(options.body)
				: options.body;
	}

	const response = await apiConnector(
		method,
		endpoint,
		data,
		headers,
		params,
		null
	);

	if (!response) {
		throw new Error("API request failed");
	}

	if (
		response.data &&
		typeof response.data === "object" &&
		"success" in response.data
	) {
		const apiResponse = response.data as ApiResponse<T>;

		if (!apiResponse.success) {
			throw new Error(
				apiResponse.message || apiResponse.error || "API request failed"
			);
		}

		return apiResponse;
	}

	throw new Error("Unexpected response format");
}

export async function uploadFormData<T>(
	endpoint: string,
	formData: FormData
): Promise<ApiResponse<T>> {
	const response = await apiConnector(
		"POST",
		endpoint,
		formData,
		{},
		null,
		null
	);

	if (!response) {
		throw new Error("Upload failed");
	}

	if (
		response.data &&
		typeof response.data === "object" &&
		"success" in response.data
	) {
		const apiResponse = response.data as ApiResponse<T>;

		if (!apiResponse.success) {
			throw new Error(
				apiResponse.message || apiResponse.error || "Upload failed"
			);
		}

		return apiResponse;
	}

	throw new Error("Unexpected response format");
}
