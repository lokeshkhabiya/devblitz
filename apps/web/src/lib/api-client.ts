import { env } from "@devblitz-v1/env/web";
import axios, { type AxiosError, type AxiosResponse, type Method } from "axios";

const API_BASE_URL = env.NEXT_PUBLIC_SERVER_URL;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

type ApiClientOptions = {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  signal?: AbortSignal;
};

function normalizeHeaders(headers?: HeadersInit): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) return Object.fromEntries(headers.entries());
  if (Array.isArray(headers)) return Object.fromEntries(headers);
  return headers as Record<string, string>;
}

export function extractAuthHeaders(
  requestHeaders?: HeadersInit
): Record<string, string> {
  const raw = normalizeHeaders(requestHeaders);
  const lower = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k.toLowerCase(), v])
  ) as Record<string, string>;

  const out: Record<string, string> = {};
  if (lower.cookie) out.cookie = lower.cookie;
  if (lower.authorization) out.authorization = lower.authorization;
  return out;
}

const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export async function apiClient<T>(
  endpoint: string,
  options?: ApiClientOptions
): Promise<ApiResponse<T>> {
  try {
    const method = (options?.method?.toUpperCase() ?? "GET") as Method;
    const headers = normalizeHeaders(options?.headers);

    let data: unknown = undefined;
    const body = options?.body as unknown;
    if (body != null) {
      if (typeof body === "string") {
        // Many callers pass `JSON.stringify(payload)` like fetch; axios prefers objects.
        try {
          data = JSON.parse(body);
        } catch {
          data = body;
        }
      } else {
        data = body;
      }
    }

    const response = await http.request<ApiResponse<T>, AxiosResponse<ApiResponse<T>>>({
      url: endpoint,
      method,
      headers,
      data,
      signal: options?.signal ?? undefined,
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiResponse<unknown>>;
      const payload = axiosError.response?.data;
      throw new Error(
        payload?.message ||
          payload?.error ||
          axiosError.message ||
          "API request failed"
      );
    }
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unexpected error occurred");
  }
}

export async function uploadFormData<T>(
  endpoint: string,
  formData: FormData
): Promise<ApiResponse<T>> {
  try {
    const response = await http.post<ApiResponse<T>>(endpoint, formData, {
      // Don't set Content-Type header; the browser/axios will include the boundary.
      headers: {},
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiResponse<unknown>>;
      const payload = axiosError.response?.data;
      throw new Error(
        payload?.message ||
          payload?.error ||
          axiosError.message ||
          "Upload failed"
      );
    }
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unexpected error occurred");
  }
}
