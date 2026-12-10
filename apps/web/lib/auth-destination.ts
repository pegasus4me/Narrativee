import { campaignsPath } from "./api/brands";
import { API_BASE_URL } from "./api-config";

const MCP_AUTHORIZE_PARAMS = ["client_id", "redirect_uri", "response_type"];

/**
 * When Claude (or another MCP client) sent the user here to sign in, the API URL that
 * finishes its OAuth request; null for an ordinary sign-in.
 */
export function mcpAuthorizeUrl(search: string): string | null {
  const params = new URLSearchParams(search);
  if (!MCP_AUTHORIZE_PARAMS.every((name) => params.has(name))) return null;
  return `${API_BASE_URL}/api/auth/mcp/authorize?${params}`;
}

export function authDestination(): string {
  if (typeof window === "undefined") return "/workspace/onboarding";
  const mcpAuthorize = mcpAuthorizeUrl(window.location.search);
  if (mcpAuthorize) return mcpAuthorize;
  const params = new URLSearchParams(window.location.search);
  const next = params.get("next");
  if (next) {
    try {
      const target = new URL(next, window.location.origin);
      if (
        target.origin === window.location.origin &&
        ([
          "/admin",
          "/competitor-ad-check",
          "/workspace",
          "/workspace/studio",
          "/workspace/campaigns",
          "/workspace/discovery",
          "/workspace/onboarding",
        ].includes(target.pathname) ||
          target.pathname.startsWith("/workspace/studio/") ||
          target.pathname.startsWith("/workspace/campaigns/"))
      ) {
        if (
          target.pathname === "/workspace" &&
          !target.searchParams.has("analysisId")
        ) {
          return "/workspace/onboarding";
        }
        if (
          target.pathname === "/workspace/studio" &&
          target.searchParams.get("setup") === "true" &&
          target.searchParams.has("website")
        ) {
          return `/workspace/onboarding?${new URLSearchParams({ website: target.searchParams.get("website")! })}`;
        }
        return `${target.pathname}${target.search}`;
      }
    } catch {
      /* Ignore malformed return destinations. */
    }
  }
  const brandId =
    params.get("brandId") || window.sessionStorage.getItem("pending_brand_id");
  if (brandId) return campaignsPath(brandId);
  const analysisId = params.get("analysisId");
  return analysisId
    ? `/workspace?analysisId=${encodeURIComponent(analysisId)}`
    : "/workspace/onboarding";
}

// Only an MCP sign-in has an absolute destination; it keeps its OAuth query when switching pages.
export const authLink = (page: "signin" | "signup", destination: string) =>
  /^https?:\/\//.test(destination)
    ? `/auth/${page}${window.location.search}`
    : `/auth/${page}?next=${encodeURIComponent(destination)}`;

export function websiteSetupPath(value: string): string {
  const input = value.trim();
  let website: URL;
  try {
    website = new URL(input.includes("://") ? input : `https://${input}`);
  } catch {
    throw new Error("Enter a valid website, like company.com.");
  }
  if (
    !["http:", "https:"].includes(website.protocol) ||
    !website.hostname.includes(".") ||
    website.username ||
    website.password
  ) {
    throw new Error("Enter a valid website, like company.com.");
  }
  website.hash = "";
  return `/workspace/onboarding?${new URLSearchParams({ website: website.toString() })}`;
}
