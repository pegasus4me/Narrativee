import type { SocialHandles } from "./brand-listening.types";

const HANDLE = /^[A-Za-z0-9._]{1,30}$/;
// Paths on instagram.com that are pages, not accounts.
const INSTAGRAM_RESERVED = new Set([
  "p",
  "reel",
  "reels",
  "explore",
  "stories",
  "accounts",
  "about",
  "direct",
]);

function parse(link: string): URL | null {
  try {
    return new URL(link);
  } catch {
    return null;
  }
}

function instagramHandle(url: URL): string | undefined {
  if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return undefined;
  const first = url.pathname.split("/").filter(Boolean)[0];
  if (!first || INSTAGRAM_RESERVED.has(first.toLowerCase())) return undefined;
  return HANDLE.test(first) ? first : undefined;
}

function tiktokHandle(url: URL): string | undefined {
  if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) return undefined;
  const first = url.pathname.split("/").filter(Boolean)[0];
  const handle = first?.startsWith("@") ? first.slice(1) : undefined;
  return handle && HANDLE.test(handle) ? handle : undefined;
}

/** The brand's Instagram and TikTok accounts, read from the links on its homepage. The first link of each kind wins. */
export function socialHandlesFromLinks(
  links: readonly string[],
): SocialHandles {
  let instagram: string | undefined;
  let tiktok: string | undefined;
  for (const link of links) {
    const url = parse(link);
    if (!url) continue;
    instagram ??= instagramHandle(url);
    tiktok ??= tiktokHandle(url);
  }
  return {
    ...(instagram ? { instagram } : {}),
    ...(tiktok ? { tiktok } : {}),
  };
}

/** The domain Trustpilot files the brand under, from its website address. */
export function trustpilotDomain(websiteUrl: string | null): string | null {
  const url = websiteUrl ? parse(websiteUrl) : null;
  return url ? url.hostname.replace(/^www\./i, "") : null;
}
