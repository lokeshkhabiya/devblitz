import type { Contest } from "@/types/contest";
import { apiClient, extractAuthHeaders } from "@/lib/api-client";

export const listContests = async (options?: {
  /**
   * Extra headers to send (e.g. client-side auth headers).
   */
  headers?: HeadersInit;
  /**
   * Incoming request headers (server-side). We'll forward only cookie/auth.
   */
  requestHeaders?: HeadersInit;
}) => {
  return apiClient<{ contests: Contest[] }>("/api/contest/list", {
    method: "GET",
    headers: {
      ...extractAuthHeaders(options?.requestHeaders),
      ...(options?.headers as Record<string, string> | undefined),
    },
  });
};