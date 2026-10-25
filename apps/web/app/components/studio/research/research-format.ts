import type { AppLanguage } from "../../providers/language-context";

const LOCALES: Readonly<Record<AppLanguage, string>> = {
  en: "en-US",
  fr: "fr-FR",
};

/** 52029 → "52K" (or "52 k" in French). */
export function formatCompact(value: number, language: AppLanguage): string {
  return new Intl.NumberFormat(LOCALES[language], {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** A euro range such as "€310–€1K", rounded because it is an order of magnitude. */
export function formatEuroRange(
  range: { readonly low: number; readonly high: number },
  language: AppLanguage,
): string {
  const format = new Intl.NumberFormat(LOCALES[language], {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
  });
  return `${format.format(range.low)}–${format.format(range.high)}`;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** "3 min ago" style label for an ISO timestamp; empty when the timestamp is unreadable. */
export function formatTimeAgo(
  at: string,
  now: number,
  language: AppLanguage,
): string {
  const time = Date.parse(at);
  if (!Number.isFinite(time)) return "";
  const elapsed = Math.max(0, now - time);
  const format = new Intl.RelativeTimeFormat(LOCALES[language], {
    numeric: "auto",
    style: "short",
  });
  if (elapsed < MINUTE_MS) return format.format(0, "second");
  if (elapsed < HOUR_MS)
    return format.format(-Math.round(elapsed / MINUTE_MS), "minute");
  if (elapsed < DAY_MS)
    return format.format(-Math.round(elapsed / HOUR_MS), "hour");
  return format.format(-Math.round(elapsed / DAY_MS), "day");
}

/** "www.yfood.com/fr/..." → "yfood.com"; falls back to the raw text for non-URLs. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
