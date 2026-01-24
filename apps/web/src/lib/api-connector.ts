import axios from "axios";
import { env } from "@devblitz-v1/env/web";

export const axiosInstance = axios.create({
  baseURL: env.NEXT_PUBLIC_SERVER_URL,
  withCredentials: true,
});

// Helper to extract auth headers for server-side requests
export function extractAuthHeaders(
  requestHeaders?: HeadersInit
): Record<string, string> {
  if (!requestHeaders) return {};

  let headers: Record<string, string> = {};

  if (requestHeaders instanceof Headers) {
    headers = Object.fromEntries(requestHeaders.entries());
  } else if (Array.isArray(requestHeaders)) {
    headers = Object.fromEntries(requestHeaders);
  } else {
    headers = requestHeaders as Record<string, string>;
  }

  // Convert to lowercase for case-insensitive lookup
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
  );

  const out: Record<string, string> = {};
  if (lower.cookie) out.cookie = lower.cookie;
  if (lower.authorization) out.authorization = lower.authorization;
  return out;
}

export const apiConnector = async (
  method: string,
  url: string,
  data: object | FormData | null,
  headers: object | null,
  params: object | null,
  responseType: "arraybuffer" | "blob" | "json" | "text" | "stream" | null
) => {
  try {
    const fields = {
      method: method,
      url: url,
      data: data || undefined,
      headers: headers || undefined,
      params: params || undefined,
      responseType: responseType || undefined,
    };

    const response = await axiosInstance(fields);
    return response;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      // Session timeout handling
      if (error?.response?.status === 408) {
        if (typeof window !== "undefined") {
          setTimeout(() => {
            localStorage.clear();
            window.location.reload();
          }, 200);
        }
      }
      return error?.response;
    }
    throw error;
  }
};
