import { billingFetch } from "./billing";
import { API_URL } from "../api-config";
import type { AdReference } from "./ad-references";
import type { TimelineEvent } from "../../../backend/src/Brand/brand-listening/research-timeline";
import type { NextChecks } from "../../../backend/src/Brand/brand-listening/research-schedule";

/** Image types the Brand Brain accepts; an SVG is turned into a PNG when it is saved. */
export const BRAIN_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const;
/** Largest image file the Brand Brain accepts, in bytes. */
export const BRAIN_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

/** True when `file` is a type and size the Brand Brain accepts. */
export const isBrainImage = (file: File): boolean =>
  file.size <= BRAIN_IMAGE_MAX_BYTES &&
  (BRAIN_IMAGE_TYPES as readonly string[]).includes(file.type);

export type BrainKind = "rule" | "inspiration" | "feedback";
export type BrainCategory =
  | "identity"
  | "color"
  | "typography"
  | "imagery"
  | "voice"
  | "layout"
  | "other";
export type BrainItem = {
  id: string;
  kind: BrainKind;
  category: BrainCategory;
  content: string;
  createdAt: string;
  source: "user" | "discovery";
  sourceUrl: string | null;
  sourceKey?: string | null;
};
export type BrainAsset = {
  id: string;
  productId?: string | null;
  kind: "rule" | "inspiration";
  category: BrainCategory;
  caption: string;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
  createdAt: string;
  source: "user" | "discovery";
  sourceUrl: string | null;
};
export type BrandProduct = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};
export type CompetitorType = "direct" | "substitute";
export type BrandCompetitor = {
  id: string;
  name: string;
  /** Pulls exactly this advertiser's ads from the Meta Ad Library. */
  metaPageId: string | null;
  domain: string | null;
  tiktokHandle: string | null;
  type: CompetitorType;
  source: "agent" | "user";
  createdAt: string;
  updatedAt: string;
};
/** A competitor ad the spying agent stored the first time it saw it. */
export type CompetitorAdFind = {
  id: string;
  competitorId: string;
  competitorName: string;
  ad: AdReference;
  firstSeenAt: string;
};
export type CompetitorFields = Pick<
  BrandCompetitor,
  "name" | "metaPageId" | "domain" | "tiktokHandle" | "type"
>;
export type BrandBrain = {
  items: BrainItem[];
  assets: BrainAsset[];
  products?: BrandProduct[];
  competitors?: BrandCompetitor[];
};

async function request<T>(
  brandId: string,
  path = "",
  init?: RequestInit,
): Promise<T> {
  const response = await billingFetch(
    `${API_URL}/brands/${encodeURIComponent(brandId)}/brain${path}`,
    {
      ...init,
      credentials: "include",
      cache: "no-store",
    },
  );
  if (response.status === 204) return undefined as T;
  // A non-JSON reply (an HTML 404 from an outdated backend) must not surface the browser's raw parse error.
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok || data === null)
    throw new Error(data?.error || "Brand Brain request failed");
  return data;
}

/** The newest competitor ads found by autopilot spying. */
export const listCompetitorAds = (brandId: string) =>
  request<CompetitorAdFind[]>(brandId, "/competitors/ads");
export const getBrandBrain = (brandId: string) => request<BrandBrain>(brandId);

export type { TimelineEvent, NextChecks };

/** What monitoring found, as dated events newest first, and when each side checks next. */
export interface ResearchTimeline {
  events: TimelineEvent[];
  nextChecks: NextChecks;
}

/** The research timeline: the brand's customers (comments, reviews, Reddit) and its competitors (ads, viral posts). */
export const getResearchTimeline = (brandId: string, signal?: AbortSignal) =>
  request<ResearchTimeline>(brandId, "/listening", { signal });
export type BusinessContext = {
  customerCategory?: string;
  ageRange?: string;
  customerProfile: string;
  expectations: string;
};
export const getBusinessContext = (brandId: string) =>
  request<BusinessContext>(brandId, "/business-context");
export const saveBusinessContext = (
  brandId: string,
  context: BusinessContext,
) =>
  request<BusinessContext>(brandId, "/business-context", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(context),
  });
export const suggestAudienceSegments = (brandId: string) =>
  request<{ segments: string[] }>(
    brandId,
    "/business-context/audience-suggestions",
    { method: "POST" },
  );
export const syncWebsiteBrain = (brandId: string) =>
  request<{ imported: number; warnings: string[] }>(brandId, "/sync", {
    method: "POST",
  });
export const approveBrainItem = (brandId: string, id: string) =>
  request<BrainItem>(brandId, `/items/${encodeURIComponent(id)}/approve`, {
    method: "POST",
  });
export const approveBrainAsset = (brandId: string, id: string) =>
  request<void>(brandId, `/assets/${encodeURIComponent(id)}/approve`, {
    method: "POST",
  });
export const addBrainItem = (
  brandId: string,
  item: Pick<BrainItem, "kind" | "category" | "content">,
) =>
  request<BrainItem>(brandId, "/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
export const updateBrainItem = (brandId: string, id: string, content: string) =>
  request<BrainItem>(brandId, `/items/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
export const archiveBrainItem = (brandId: string, id: string) =>
  request<void>(brandId, `/items/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
export const createBrandProduct = (
  brandId: string,
  product: Pick<BrandProduct, "name" | "description">,
) =>
  request<BrandProduct>(brandId, "/products", {
    method: "POST",
    body: JSON.stringify(product),
    headers: { "Content-Type": "application/json" },
  });
export const extractBrandProducts = (brandId: string) =>
  request<{
    imported: number;
    refreshed: number;
    photos: number;
    warnings: string[];
  }>(brandId, "/products/extract", { method: "POST" });
export const updateBrandProduct = (
  brandId: string,
  id: string,
  product: Pick<BrandProduct, "name" | "description">,
) =>
  request<BrandProduct>(brandId, `/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(product),
    headers: { "Content-Type": "application/json" },
  });
export const archiveBrandProduct = (brandId: string, id: string) =>
  request<void>(brandId, `/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
export const createBrandCompetitor = (
  brandId: string,
  competitor: CompetitorFields,
) =>
  request<BrandCompetitor>(brandId, "/competitors", {
    method: "POST",
    body: JSON.stringify(competitor),
    headers: { "Content-Type": "application/json" },
  });
export const updateBrandCompetitor = (
  brandId: string,
  id: string,
  competitor: CompetitorFields,
) =>
  request<BrandCompetitor>(brandId, `/competitors/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(competitor),
    headers: { "Content-Type": "application/json" },
  });
export const archiveBrandCompetitor = (brandId: string, id: string) =>
  request<void>(brandId, `/competitors/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
export const uploadBrainAsset = (
  brandId: string,
  file: File,
  kind: "rule" | "inspiration",
  category: BrainCategory,
  caption: string,
  productId?: string,
) => {
  const params = new URLSearchParams({ kind, category, caption });
  if (productId) params.set("productId", productId);
  return request<BrainAsset>(brandId, `/assets?${params}`, {
    method: "POST",
    headers: {
      "Content-Type": file.type,
      "X-Filename": encodeURIComponent(file.name),
    },
    body: file,
  });
};
export const archiveBrainAsset = (brandId: string, id: string) =>
  request<void>(brandId, `/assets/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
export const brainAssetUrl = (brandId: string, id: string) =>
  `${API_URL}/brands/${encodeURIComponent(brandId)}/brain/assets/${encodeURIComponent(id)}`;
