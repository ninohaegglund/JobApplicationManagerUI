import { apiRequest } from "./httpClient";
import type { DashboardInsightsResponse } from "../types/dashboardInsights";

const API_BASE_URL =
  import.meta.env.VITE_JOB_APPLICATION_API_BASE_URL ?? "https://localhost:7269";

export function getDashboardInsights(
  options: { refresh?: boolean; signal?: AbortSignal } = {}
): Promise<DashboardInsightsResponse> {
  const query = options.refresh ? "?refresh=true" : "";
  return apiRequest<DashboardInsightsResponse>(API_BASE_URL, `/api/dashboard/insights${query}`, {
    method: "POST",
    requiresAuth: true,
    signal: options.signal,
  });
}
