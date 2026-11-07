import { billingFetch } from "./billing";
import { API_URL } from "../api-config";

export interface Brand {
  id: string;
  name: string;
  url: string | null;
  analysisId?: string | null;
  provisional: boolean;
  /** Absent on a brand rebuilt from a legacy analysis, which is never spied on. */
  competitorSpying?: boolean;
  createdAt: string;
  updatedAt: string;
}

export class BrandApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await billingFetch(`${API_URL}/brands${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw new BrandApiError(
      response.status,
      data.error || "Unable to load your brands",
    );
  return data as T;
}

export const listBrands = () => request<Brand[]>("");
export const removeBrand = (id: string) =>
  request<{
    projectIds: string[];
    analysisIds: string[];
    warning: string | null;
  }>(`/${encodeURIComponent(id)}`, { method: "DELETE" });
export const getBrand = (id: string) =>
  request<Brand>(`/${encodeURIComponent(id)}`);
/** Turns autopilot competitor spying on or off for a signed-in user's brand. */
export const setCompetitorSpying = (id: string, competitorSpying: boolean) =>
  request<{ competitorSpying: boolean }>(`/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ competitorSpying }),
  });
export const claimBrand = (id: string) =>
  request<Brand>(`/${encodeURIComponent(id)}/claim`, { method: "POST" });
export const brandFromAnalysis = (id: string) =>
  request<Brand>(`/from-analysis/${encodeURIComponent(id)}`, {
    method: "POST",
  });
export const createBrand = (input: {
  name?: string;
  url?: string;
  key: string;
}) => request<Brand>("", { method: "POST", body: JSON.stringify(input) });

export const campaignsPath = (id: string, showScan = false) => {
  const params = new URLSearchParams({ brandId: id });
  if (showScan) params.set("scan", "true");
  return `/workspace/campaigns?${params}`;
};

export const analysisPath = (id: string) =>
  `/workspace?${new URLSearchParams({ analysisId: id, onboarding: "true" })}`;

export function rememberBrand(brand: Brand) {
  if (brand.provisional)
    window.sessionStorage.setItem("pending_brand_id", brand.id);
}
