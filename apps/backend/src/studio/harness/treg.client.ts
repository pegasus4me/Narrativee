import { z } from "zod";
import { normalizePublicUrl } from "../../analysis/url-policy";
import type { ResearchAd, ResearchEndpoint, Source } from "./harness.schema";
import { HarnessLimitError } from "./harness.progress";

export const AD_LIBRARY_CAPABILITIES = new Set([
  "meta-ads.library.search",
  "meta-ads.library.advertiser",
]);
const capabilities = new Set([
  "web.search",
  "web.extract",
  "web.answer",
  "web.extract.batch",
  ...AD_LIBRARY_CAPABILITIES,
]);
const AD_LIBRARY_URL =
  /^https:\/\/(?:www\.)?facebook\.com\/ads\/library\/?\?id=(\d+)$/;

/** One permalink per ad, so citations match whichever form a provider returned. */
export function canonicalAdLibraryUrl(url: string): string {
  const id = AD_LIBRARY_URL.exec(url)?.[1];
  return id ? `https://www.facebook.com/ads/library/?id=${id}` : url;
}
const RECOMMENDED_RESEARCH_TOOLS = [
  "scrapecreators.x.v1-facebook-adlibrary-search-ads (Meta ads by keyword or brand, with country)",
  "crawl4ai.meta-ads.library.search (Meta ads by keyword)",
  "treg.meta-ads.library.advertiser (Meta ads of one advertiser by company_name or company_domain)",
  "treg.web.extract (read one page by url)",
].join("; ");
const endpointId = z.string().regex(/^[a-z0-9][a-z0-9_.-]{1,150}$/);
const descriptor = z.object({
  id: endpointId,
  method: z.enum(["GET", "POST"]),
  capability: z.string(),
  kind: z.enum(["data", "routed"]),
  async: z.null().optional(),
  input: z.unknown(),
  cost: z.unknown(),
});
export function researchDescriptor(value: unknown): ResearchEndpoint {
  const parsed = descriptor.parse(value);
  if (!capabilities.has(parsed.capability))
    throw new Error(
      "This tool is outside the harness's research capabilities.",
    );
  // Meta's official API through Treg needs Narrativee's own verified Meta credential.
  if (parsed.id.startsWith("meta-ad-library."))
    throw new Error(
      "Meta's official Ad Library API is not connected. Use search_advertiser_ads or a scrapecreators/crawl4ai provider.",
    );
  return parsed;
}

function clean(value: unknown, depth = 0): unknown {
  if (depth > 15) return null;
  if (Array.isArray(value))
    return value.slice(0, 30).map((v) => clean(v, depth + 1));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([k]) => !/token|secret|credential|authorization|api.?key/i.test(k),
        )
        .map(([k, v]) => [k, clean(v, depth + 1)]),
    );
  if (typeof value === "string") {
    if (/access_token=|api_key=|bearer\s/i.test(value))
      return "[credential omitted]";
    return value.slice(0, 6000);
  }
  return value;
}
export function researchSources(value: unknown): Source[] {
  const found = new Map<string, Source>();
  function visit(node: unknown, depth: number) {
    if (!node || depth > 15) return;
    if (Array.isArray(node)) {
      node.forEach((v) => visit(v, depth + 1));
      return;
    }
    if (typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    for (const [key, value] of Object.entries(obj)) {
      if (
        /^(url|source_url|ad_url|ad_snapshot_url|page_url|link_url)$/.test(
          key,
        ) &&
        typeof value === "string"
      ) {
        try {
          const url = canonicalAdLibraryUrl(normalizePublicUrl(value));
          if (!/[?&](access_token|api_key|token)=/i.test(url))
            found.set(url, {
              url,
              title: String(obj.title ?? obj.page_name ?? url).slice(0, 180),
            });
        } catch {
          /* Non-public and media URLs are not evidence. */
        }
      }
      visit(value, depth + 1);
    }
  }
  visit(value, 0);
  return [...found.values()].slice(0, 40);
}

// Scraped ad-library rows report delivery dates as Unix seconds.
function unixDate(value: unknown): string | null {
  return typeof value === "number" && value > 0
    ? new Date(value * 1000).toISOString()
    : null;
}

function firstReach(...values: unknown[]): number | null {
  const reach = values.find(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value > 0,
  );
  return reach ?? null;
}

// Only ad-library responses qualify; a web search result or a library URL alone is not an observed ad.
export function researchAds(value: unknown): ResearchAd[] {
  const ads = new Map<string, ResearchAd>();
  const visit = (node: unknown, depth = 0) => {
    if (!node || depth > 12) return;
    if (Array.isArray(node)) {
      node.forEach((item) => visit(item, depth + 1));
      return;
    }
    if (typeof node !== "object") return;
    const row = node as Record<string, unknown>;
    const record = (value: unknown): Record<string, unknown> =>
      value && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
    const list = (value: unknown): unknown[] =>
      Array.isArray(value) ? value : [];
    const snapshot = row.snapshot ? record(row.snapshot) : row;
    const id = String(row.ad_archive_id ?? row.adArchiveID ?? row.id ?? "");
    const advertiser = row.page_name ?? row.pageName ?? snapshot.page_name;
    const text = [
      typeof snapshot.body === "string"
        ? snapshot.body
        : record(snapshot.body).text,
      ...list(row.ad_creative_bodies),
      snapshot.title,
      ...list(snapshot.cards).map(
        (card) => record(card).body ?? record(card).title,
      ),
    ]
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      // Carousel cards often repeat the main body verbatim.
      .filter((item, index, all) => item && all.indexOf(item) === index)
      .join("\n")
      .slice(0, 4000);
    // Carousel and dynamic (DCO) ads keep their visuals on each card, not on the snapshot.
    const media = [
      ...list(snapshot.images),
      ...list(snapshot.videos),
      ...list(snapshot.cards),
    ]
      .flatMap((item) =>
        typeof item === "string"
          ? [item]
          : [
              record(item).original_image_url,
              record(item).resized_image_url,
              record(item).video_preview_image_url,
              record(item).video_hd_url,
              record(item).video_sd_url,
            ],
      )
      .filter((url): url is string => typeof url === "string")
      .filter((url) => {
        try {
          normalizePublicUrl(url);
          return !/[?&](token|access_token|api_key)=/i.test(url);
        } catch {
          return false;
        }
      })
      .slice(0, 4);
    if (
      /^\d+$/.test(id) &&
      typeof advertiser === "string" &&
      advertiser.trim() &&
      (text.trim() || media.length)
    ) {
      let landingUrl: string | null = null;
      try {
        if (typeof snapshot.link_url === "string")
          landingUrl = normalizePublicUrl(snapshot.link_url);
      } catch {
        /* Optional landing page. */
      }
      ads.set(id, {
        id,
        advertiser: advertiser.slice(0, 180),
        text,
        media,
        sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
        landingUrl,
        format:
          typeof snapshot.display_format === "string"
            ? snapshot.display_format
            : null,
        active: typeof row.is_active === "boolean" ? row.is_active : null,
        startedAt:
          typeof row.ad_delivery_start_time === "string"
            ? row.ad_delivery_start_time
            : typeof row.adDeliveryStartTime === "string"
              ? row.adDeliveryStartTime
              : unixDate(row.start_date),
        endedAt:
          typeof row.ad_delivery_stop_time === "string"
            ? row.ad_delivery_stop_time
            : unixDate(row.end_date),
        euReach: firstReach(row.eu_total_reach, row.reach_estimate),
        variantCount: firstReach(row.collation_count, row.collationCount),
        platforms: [
          ...list(row.publisher_platforms),
          ...list(row.publisher_platform),
        ]
          .filter((platform) => typeof platform === "string")
          .map((platform) => platform.toUpperCase()),
      });
    }
    Object.values(row).forEach((item) => visit(item, depth + 1));
  };
  visit(value);
  return [...ads.values()].slice(0, 30);
}

export class TregClient {
  constructor(private readonly transport: typeof fetch = fetch) {}
  async discover(query: string) {
    const response = await this.transport(
      `https://treg.to/catalog/search?${new URLSearchParams({ q: query, limit: "8" })}`,
      { signal: AbortSignal.timeout(20_000) },
    );
    if (!response.ok)
      throw new Error("Tool discovery is unavailable. Retry later.");
    const data = z
      .object({ results: z.array(z.record(z.string(), z.unknown())) })
      .parse(await response.json());
    const results = data.results.flatMap((candidate) => {
      try {
        const endpoint = researchDescriptor(candidate);
        return [
          {
            id: endpoint.id,
            name: candidate.name,
            summary: String(candidate.summary ?? "").slice(0, 400),
            capability: endpoint.capability,
            method: endpoint.method,
            cost: endpoint.cost,
          },
        ];
      } catch {
        return [];
      }
    });
    return {
      results,
      hint: `${results.length ? "Inspect exact inputs before calling. If a provider fails or returns no relevant ads, try another provider or a specific competitor name; an empty result does not prove no ads exist." : "No supported research tools matched. Use short task words such as 'web extract' or 'meta ads library search'."} Known tools: ${RECOMMENDED_RESEARCH_TOOLS}. For web search, call search_web instead.`,
    };
  }
  async inspect(id: string) {
    endpointId.parse(id);
    const response = await this.transport(
      `https://treg.to/catalog/endpoints/${id}`,
      { signal: AbortSignal.timeout(20_000) },
    );
    if (!response.ok)
      throw new Error("This research tool could not be inspected.");
    const data = z.record(z.string(), z.unknown()).parse(await response.json());
    return researchDescriptor(data.endpoint ?? data);
  }
  async execute(options: {
    endpoint: ResearchEndpoint;
    query: Record<string, string>;
    body: Record<string, unknown>;
    runId: string;
    callId: string;
    userId: string;
    brandId: string;
    ceilingMicro: number;
  }) {
    const { endpoint, query, body, ceilingMicro } = options;
    if (!process.env.TREG_TOKEN)
      throw new Error(
        "Configure the server's TREG_TOKEN before launching research.",
      );
    if (!Number.isSafeInteger(ceilingMicro) || ceilingMicro <= 0)
      throw new Error("The research budget has been reached.");
    for (const key of [...Object.keys(query), ...Object.keys(body)])
      if (/token|secret|authorization|api.?key|headers/i.test(key))
        throw new Error("Research tools cannot receive credentials.");
    const serialized = JSON.stringify({ query, body });
    for (const match of serialized.matchAll(/https?:\/\/[^\s"<>\\]+/g))
      normalizePublicUrl(match[0]);
    const url = new URL(
      `https://treg.to/call/${endpointId.parse(endpoint.id)}`,
    );
    for (const [key, value] of Object.entries(query))
      url.searchParams.set(key, value);
    const response = await this.transport(url, {
      method: endpoint.method,
      redirect: "error",
      signal: AbortSignal.timeout(90_000),
      headers: {
        "X-Treg-Token": process.env.TREG_TOKEN,
        "X-Treg-Meta": `customer=${options.userId}, workspace=${options.brandId}, run=${options.runId}`,
        "X-Treg-Route-Max-Cost": String(ceilingMicro / 1_000_000),
        "Idempotency-Key": `narrativee:${options.runId}:${options.callId}`,
        "Content-Type": "application/json",
      },
      ...(endpoint.method === "POST" ? { body: JSON.stringify(body) } : {}),
    });
    const costMicro = Number(response.headers.get("X-Treg-Cost-Micro") ?? 0);
    if (
      !Number.isSafeInteger(costMicro) ||
      costMicro < 0 ||
      costMicro > ceilingMicro
    )
      throw new Error(
        "Research usage could not be reconciled. This run needs review.",
      );
    // A rejected server credential fails every provider, so retrying only burns the run.
    if (response.status === 401)
      throw new HarnessLimitError(
        "Research is unavailable: the research provider rejected Narrativee's server credential (TREG_TOKEN). Your evidence is saved; resume once it is fixed.",
      );
    const raw = await response.json().catch(() => null);
    const safe = clean(raw) as Record<string, unknown> | null;
    const data = response.ok
      ? (safe ?? { results: [] })
      : {
          error: `Research tool returned HTTP ${response.status}. Try another provider.`,
          status: response.status,
          detail: JSON.stringify(safe).slice(0, 1500),
        };
    const ads =
      response.ok && AD_LIBRARY_CAPABILITIES.has(endpoint.capability)
        ? researchAds(data)
        : [];
    const originalCost = Number(
      response.headers.get("X-Treg-Original-Cost-Micro") ?? 0,
    );
    if (
      !Number.isSafeInteger(originalCost) ||
      originalCost < 0 ||
      originalCost > ceilingMicro
    )
      throw new Error("Recovered research usage needs review.");
    return {
      data,
      costMicro,
      budgetCostMicro: Math.max(costMicro, originalCost),
      callId: response.headers.get("X-Treg-Call-Id"),
      ads,
      ...(AD_LIBRARY_CAPABILITIES.has(endpoint.capability)
        ? {
            hint: ads.length
              ? "Filter unrelated keyword matches. Select relevant competitors by observed advertiser and product; do not treat ordering as performance."
              : "No usable ads were retrieved. Try the competitor BRAND NAME alone, fewer keywords, or a different provider. Keep the campaign country; if no market was specified, use ALL. Do not repeatedly call a rejected native Meta connection.",
          }
        : {}),
      // Ad searches return dozens of unrelated ads; only selected ones become citable sources.
      sources: AD_LIBRARY_CAPABILITIES.has(endpoint.capability)
        ? []
        : researchSources(data),
    };
  }
}
