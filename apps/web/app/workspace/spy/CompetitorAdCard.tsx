"use client";

import { ExternalLink } from "lucide-react";
import type { CompetitorAdFind } from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";

const formatDate = (value: string, locale: string): string =>
  new Date(value).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** One competitor ad the spying agent found: who ran it, when it was spotted and its copy. */
export default function CompetitorAdCard({
  find,
}: {
  find: CompetitorAdFind;
}): React.ReactNode {
  const { t, language } = useLanguage();
  const { ad } = find;

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border p-5 dark:border-transparent dark:bg-[#1e1f23]">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-medium">
            {find.competitorName}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("Spotted")} {formatDate(find.firstSeenAt, language)}
            {ad.startedAt &&
              ` · ${t("Running since")} ${formatDate(ad.startedAt, language)}`}
          </p>
        </div>
        <a
          href={ad.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("View in Ad Library")}
          title={t("View in Ad Library")}
          className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </header>
      {ad.imageUrl && (
        <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
          {/* Remote Meta CDN image; next/image would need every fbcdn host whitelisted. */}
          <img
            src={ad.imageUrl}
            alt={`${t("Ad by")} ${find.competitorName}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-contain"
          />
        </div>
      )}
      <p className="line-clamp-4 whitespace-pre-line text-sm">
        {ad.text || (
          <span className="text-muted-foreground">{t("No ad text")}</span>
        )}
      </p>
      {ad.platforms && ad.platforms.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {ad.platforms.map((platform) => (
            <li
              key={platform}
              className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize text-muted-foreground"
            >
              {platform.toLowerCase()}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
