import type { FirecrawlDocument } from "./firecrawl.client";

const CONTEXT_DEV_API = "https://api.context.dev/v1";
const SCRAPE_TIMEOUT_MS = 60_000;

/** A scrape format in Firecrawl's request shape, which callers already use. */
export type ScrapeFormat = string | Record<string, unknown>;

interface ContextDevOutput<TData> {
  requested?: boolean;
  success?: boolean | null;
  data?: TData | null;
  message?: string;
}

interface ContextDevResponse {
  url?: string;
  markdown?: ContextDevOutput<string>;
  screenshot?: ContextDevOutput<string>;
  json?: ContextDevOutput<unknown>;
  parsed?: ContextDevOutput<unknown>;
  metadata?: {
    title?: string;
    description?: string;
    sourceUrl?: string;
    finalUrl?: string;
  };
  message?: string;
}

interface ContextDevBrand {
  brand?: {
    colors?: Array<{ hex?: string; source?: string }>;
    logos?: Array<{ url?: string; type?: string }>;
  };
}

interface ContextDevStyleguide {
  styleguide?: {
    colors?: { accent?: string; background?: string; text?: string };
    typography?: {
      headings?: { h1?: { fontFamily?: string } };
      p?: { fontFamily?: string };
    };
  };
}

/** Scrapes pages through context.dev and returns them in Firecrawl's document shape. */
export class ContextDevClient {
  constructor(private readonly apiKey: string) {}

  /** Scrapes `url` for the given Firecrawl-style formats; throws when any requested output fails. */
  async scrape(url: string, formats: readonly ScrapeFormat[]): Promise<FirecrawlDocument> {
    const [page, branding] = await Promise.all([
      this.request<ContextDevResponse>("/web/scrape", {
        method: "POST",
        body: JSON.stringify({ url, ...contextDevRequest(formats) }),
      }),
      formats.includes("branding") ? this.branding(url) : undefined,
    ]);
    return { ...firecrawlDocument(page), branding };
  }

  // Branding is a nice-to-have on a scan, so a failure leaves it empty instead of failing the scrape.
  private async branding(url: string): Promise<Record<string, unknown> | undefined> {
    const [brand, guide] = await Promise.allSettled([
      this.request<ContextDevBrand>("/brand/retrieve", {
        method: "POST",
        body: JSON.stringify({ type: "by_domain", domain: new URL(url).hostname }),
      }),
      this.request<ContextDevStyleguide>(
        `/web/styleguide?${new URLSearchParams({ directUrl: url })}`,
        { method: "GET" },
      ),
    ]);
    if (brand.status === "rejected" && guide.status === "rejected") {
      console.warn("context.dev branding failed", brand.reason, guide.reason);
      return undefined;
    }
    return firecrawlBranding(
      brand.status === "fulfilled" ? brand.value : {},
      guide.status === "fulfilled" ? guide.value : {},
    );
  }

  private async request<TResponse>(path: string, init: RequestInit): Promise<TResponse> {
    const response = await fetch(`${CONTEXT_DEV_API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(SCRAPE_TIMEOUT_MS),
    });
    const result = (await response.json()) as TResponse & { message?: string };
    if (!response.ok)
      throw new Error(result.message ?? `context.dev ${path} failed with ${response.status}`);
    return result;
  }
}

/** Returns a context.dev client when `CONTEXT_DEV_API_KEY` is set. */
export function contextDevFromEnv(): ContextDevClient | undefined {
  const key = process.env.CONTEXT_DEV_API_KEY;
  return key ? new ContextDevClient(key) : undefined;
}

function contextDevRequest(formats: readonly ScrapeFormat[]): Record<string, unknown> {
  const request: Record<string, unknown> = {
    sharedParams: { dismissPopups: true },
  };
  const out: Record<string, boolean> = {};
  for (const format of formats) {
    if (format === "markdown") out.markdown = true;
    if (format === "screenshot") out.screenshot = true;
    if (format === "links") {
      out.parse = true;
      request.parseParams = { type: "prebuilt", parser: "links" };
    }
    if (typeof format === "object" && format.type === "json") {
      out.json = true;
      request.jsonParams = { schema: format.schema, instructions: format.prompt };
    }
  }
  request.formats = out;
  return request;
}

function firecrawlDocument(result: ContextDevResponse): FirecrawlDocument {
  return {
    markdown: requiredData(result.markdown, "markdown"),
    screenshot: requiredData(result.screenshot, "screenshot"),
    json: requiredData(result.json, "json"),
    links: linkUrls(requiredData(result.parsed, "links")),
    metadata: {
      sourceURL: result.metadata?.finalUrl ?? result.url ?? result.metadata?.sourceUrl,
      title: result.metadata?.title,
      description: result.metadata?.description,
    },
  };
}

/** Maps context.dev brand + styleguide into Firecrawl's `branding` shape that the brand brain reads. */
export function firecrawlBranding(
  { brand }: ContextDevBrand,
  { styleguide }: ContextDevStyleguide,
): Record<string, unknown> {
  const siteColor = brand?.colors?.find((color) => color.source === "site")?.hex;
  const logos = brand?.logos ?? [];
  const logo = (logos.find((item) => item.type === "logo") ?? logos[0])?.url;
  return {
    colors: {
      primary: siteColor ?? styleguide?.colors?.accent,
      accent: styleguide?.colors?.accent,
      background: styleguide?.colors?.background,
      textPrimary: styleguide?.colors?.text,
    },
    typography: {
      fontFamilies: {
        heading: styleguide?.typography?.headings?.h1?.fontFamily,
        body: styleguide?.typography?.p?.fontFamily,
      },
    },
    logo,
  };
}

function requiredData<TData>(
  output: ContextDevOutput<TData> | undefined,
  name: string,
): TData | undefined {
  if (!output?.requested) return undefined;
  if (output.success !== true || output.data == null)
    throw new Error(output.message ?? `context.dev ${name} output failed`);
  return output.data;
}

// shortcut: the prebuilt links parser's item shape is not documented, so accept strings or { url } objects.
function linkUrls(data: unknown): string[] | undefined {
  if (data === undefined) return undefined;
  const items = Array.isArray(data)
    ? data
    : Array.isArray((data as { links?: unknown }).links)
      ? (data as { links: unknown[] }).links
      : [];
  return items.flatMap((item) => {
    if (typeof item === "string") return [item];
    const url = (item as { url?: unknown } | null)?.url;
    return typeof url === "string" ? [url] : [];
  });
}
