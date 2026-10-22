import { API_URL } from "../api-config";

export type AdminOverview = {
  capturedAt: string;
  summary: {
    total_users: number;
    new_users_7d: number;
    active_users_7d: number;
    waitlist_signups: number;
    brands: number;
    campaigns: number;
    projects: number;
    paying_users: number;
    operations_30d: number;
    ai_cost_usd_30d: number;
  };
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    email_verified: boolean;
    created_at: string;
    plan: string;
    status: string;
    brands: number;
    campaigns: number;
    last_seen_at: string | null;
  }>;
};

export async function getAdminOverview(signal?: AbortSignal) {
  const response = await fetch(`${API_URL}/admin/overview`, {
    credentials: "include",
    cache: "no-store",
    signal,
  });
  const data = (await response.json().catch(() => null)) as
    | (AdminOverview & { error?: string })
    | null;

  if (!response.ok || !data) {
    const error = new Error(data?.error ?? "Unable to load admin dashboard");
    Object.assign(error, { status: response.status });
    throw error;
  }

  return data;
}
