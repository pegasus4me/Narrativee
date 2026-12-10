import { billingFetch } from "./billing";
import { API_URL } from "../api-config";
import type {
  StartedProposal,
  StrategistMessage,
  StrategistProposal,
  StrategistState,
  StrategyMemo,
} from "../../../backend/src/strategist/strategist.types";

export type { StartedProposal, StrategistMessage, StrategistProposal, StrategistState, StrategyMemo };

async function request<T>(brandId: string, path = "", init?: RequestInit): Promise<T> {
  const response = await billingFetch(
    `${API_URL}/brands/${encodeURIComponent(brandId)}/brain/strategist${path}`,
    { ...init, credentials: "include", cache: "no-store" },
  );
  // A non-JSON reply must not surface the browser's raw parse error.
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || data === null) throw new Error(data?.error || "Your strategist is unavailable. Please retry.");
  return data;
}

/** The strategist's latest review and the test proposals waiting on the brand. */
export const getStrategist = (brandId: string, signal?: AbortSignal) =>
  request<StrategistState>(brandId, "", { signal });

/** The test a campaign was started from; null for a campaign made by hand. */
export const getCampaignTest = (brandId: string, campaignId: string, signal?: AbortSignal) =>
  request<{ proposal: StrategistProposal | null }>(brandId, `/campaigns/${encodeURIComponent(campaignId)}`, { signal });

/** Starts a proposed test: its campaign and creative are created, and the brief its research starts from comes back. */
export const startStrategistProposal = (brandId: string, proposalId: string) =>
  request<StartedProposal>(brandId, `/proposals/${encodeURIComponent(proposalId)}/start`, { method: "POST" });

/** Sets a proposal aside; the strategist will not propose it again while it is waiting. */
export const dismissStrategistProposal = (brandId: string, proposalId: string) =>
  request<{ status: "dismissed" }>(brandId, `/proposals/${encodeURIComponent(proposalId)}/dismiss`, { method: "POST" });

/** The brand's conversation with its strategist, oldest first. */
export const getStrategistChat = (brandId: string, signal?: AbortSignal) =>
  request<{ messages: StrategistMessage[] }>(brandId, "/chat", { signal });

/** Sends the team's message; the whole conversation comes back with the strategist's reply. */
export const sendStrategistChat = (brandId: string, text: string) =>
  request<{ messages: StrategistMessage[] }>(brandId, "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
