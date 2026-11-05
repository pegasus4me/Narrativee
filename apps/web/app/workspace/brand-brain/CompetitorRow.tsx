"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { BrandCompetitor } from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";

const metaAdsUrl = (pageId: string) =>
  `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&view_all_page_id=${encodeURIComponent(pageId)}`;

function SourceLink({
  href,
  label,
}: {
  href: string | null;
  label: string;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!href)
    return (
      <span className="text-muted-foreground/70">
        {label}: {t("not found")}
      </span>
    );
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 hover:text-foreground"
    >
      {label}
    </a>
  );
}

/** One competitor with its research sources; editing is offered only where onEdit is given. */
export function CompetitorRow({
  competitor,
  busy,
  removing,
  onEdit,
  onAskRemove,
  onConfirmRemove,
  onCancelRemove,
}: {
  competitor: BrandCompetitor;
  busy: boolean;
  removing: boolean;
  onEdit?: () => void;
  onAskRemove: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {competitor.name}
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
            {t(competitor.type === "direct" ? "Direct" : "Substitute")}
          </span>
        </p>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <SourceLink
            label={competitor.domain ?? t("Website")}
            href={competitor.domain ? `https://${competitor.domain}` : null}
          />
          <SourceLink
            label={t("Meta ads")}
            href={competitor.metaPageId ? metaAdsUrl(competitor.metaPageId) : null}
          />
          <SourceLink
            label={competitor.tiktokHandle ? `@${competitor.tiktokHandle}` : "TikTok"}
            href={
              competitor.tiktokHandle
                ? `https://www.tiktok.com/@${competitor.tiktokHandle}`
                : null
            }
          />
        </p>
      </div>
      {removing ? (
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <button
            type="button"
            disabled={busy}
            onClick={onConfirmRemove}
            className="font-medium text-destructive disabled:opacity-40"
          >
            {t("Remove")}
          </button>
          <button
            type="button"
            onClick={onCancelRemove}
            className="text-muted-foreground underline"
          >
            {t("Keep")}
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          {onEdit && (
            <button
              type="button"
              disabled={busy}
              onClick={onEdit}
              aria-label={t("Edit {name}").replace("{name}", competitor.name)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <Pencil size={15} />
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onAskRemove}
            aria-label={t("Remove {name}").replace("{name}", competitor.name)}
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </li>
  );
}
