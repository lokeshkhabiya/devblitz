import axios, { type AxiosInstance, AxiosError } from "axios";
import { getAuthToken, getSessionCookie } from "./auth.js";
import chalk from "chalk";

const DEFAULT_BASE_URL =
    process.env.DEVBLITZ_API_URL || "http://localhost:8000";

let apiClient: AxiosInstance | null = null;

export function getApiClient(): AxiosInstance {
    if (!apiClient) {
        apiClient = axios.create({
            baseURL: DEFAULT_BASE_URL,
            withCredentials: true,
            headers: {
                "Content-Type": "application/json",
            },
        });

        apiClient.interceptors.request.use((config) => {
            const token = getAuthToken();
            const cookie = getSessionCookie();

            // If we have a token, use Bearer auth
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }

            if (cookie && !token) {
                config.headers.Cookie = cookie;
            }

            return config;
        });

        apiClient.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                if (error.response?.status === 401) {
                    console.error(
                        chalk.red(
                            "\n❌ Authentication required. Please run: devblitz login"
                        )
                    );
                }
                return Promise.reject(error);
            }
        );
    }

    return apiClient;
}

export async function apiRequest<T>(
    method: "get" | "post" | "put" | "delete",
    url: string,
    data?: any
): Promise<T> {
    const client = getApiClient();
    try {
        const response = await client.request<T>({
            method,
            url,
            data,
        });
        return response.data as T;
    } catch (error: any) {
        if (error.response) {
            const message =
                error.response.data?.message ||
                error.response.data?.error ||
                error.response.data?.success === false
                    ? error.response.data?.message || "API request failed"
                    : "API request failed";
            throw new Error(message);
        }
        throw error;
    }
}

export function getBaseUrl(): string {
    return DEFAULT_BASE_URL;
}
