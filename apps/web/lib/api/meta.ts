import { API_URL } from "../api-config";

export type MetaConnectionStatus = {
  configured: boolean;
  connection: {
    name: string;
    expiresAt: string;
    expired: boolean;
    adAccountId: string | null;
    adAccountName: string | null;
  } | null;
};

export type MetaAdAccount = {
  id: string;
  name: string;
  currency: string;
  account_status: number;
  timezone_name: string;
};

async function request<T>(
  brandId: string,
  path = "",
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `${API_URL}/meta/brands/${encodeURIComponent(brandId)}${path}`,
    {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...init?.headers },
    },
  );
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok || !data)
    throw new Error(
      data?.error || "Meta connection is unavailable. Please retry.",
    );
  return data as T;
}

export const getMetaConnection = (brandId: string, signal?: AbortSignal) =>
  request<MetaConnectionStatus>(brandId, "", { signal });
/** Starts Meta OAuth; `returnTo` picks the workspace page the callback lands on. */
export const connectMeta = (
  brandId: string,
  returnTo: "integrations" | "onboarding" = "integrations",
) =>
  request<{ url: string }>(brandId, "/connect", {
    method: "POST",
    body: JSON.stringify({ returnTo }),
  });
export const disconnectMeta = (brandId: string) =>
  request<{ disconnected: boolean }>(brandId, "", { method: "DELETE" });
export const getMetaAdAccounts = (brandId: string, cursor?: string) =>
  request<{ accounts: MetaAdAccount[]; cursor: string | null }>(
    brandId,
    `/ad-accounts${cursor ? `?${new URLSearchParams({ cursor })}` : ""}`,
  );
export const selectMetaAdAccount = (brandId: string, accountId: string) =>
  request<{ account: MetaAdAccount }>(brandId, "/ad-account", {
    method: "PUT",
    body: JSON.stringify({ accountId }),
  });

/** Spend and Meta-attributed sales; ROAS and cost per purchase are derived. */
export interface PerformanceMetrics {
  spend: number;
  purchases: number;
  purchaseValue: number;
}

/** One creative's results across every Meta ad it runs in. */
export interface CreativePerformance {
  assetId: string;
  projectId: string;
  ads: number;
  /** Its ad mixes several creatives and Meta gave no per-image split. */
  shared: boolean;
  metrics: PerformanceMetrics;
}

/** Performance of a creative file or a campaign over the last `days`. */
export interface CreativePerformanceReport {
  days: number;
  currency: string | null;
  totals: PerformanceMetrics;
  daily: ({ date: string } & PerformanceMetrics)[];
  creatives: CreativePerformance[];
}

/** Which creatives a report covers. */
export type PerformanceScope =
  | { kind: "project"; id: string }
  | { kind: "campaign"; id: string }
  | { kind: "brand" };

export const getCreativePerformance = (
  brandId: string,
  scope: PerformanceScope,
  days: number,
  signal?: AbortSignal,
) =>
  request<CreativePerformanceReport>(
    brandId,
    `/creative-performance?${new URLSearchParams({
      days: String(days),
      ...(scope.kind !== "brand" && {
        [scope.kind === "project" ? "projectId" : "campaignId"]: scope.id,
      }),
    })}`,
    { signal },
  );
export const syncCreativePerformance = (brandId: string) =>
  request<{ links: number; insightRows: number; imageInsightRows: number }>(
    brandId,
    "/creative-performance/sync",
    { method: "POST" },
  );
