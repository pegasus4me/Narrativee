"use client";

import { useLanguage } from "../providers/language-context";
import CampaignRow from "./CampaignRow";
import type { CampaignGroup } from "./campaign-status";
import { useHomeCampaigns } from "./use-home-campaigns";

const GROUPS: ReadonlyArray<{ id: CampaignGroup; title: string }> = [
  { id: "needs", title: "Needs you" },
  { id: "working", title: "Working now" },
  { id: "live", title: "Live" },
  { id: "idle", title: "Other campaigns" },
];

/** The brand's campaigns as the strategist runs them: what waits on the brand first, then what it is working on, then what is live. */
export default function HomeCampaignList({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const { rows, isLoading, error } = useHomeCampaigns(brandId);

  if (isLoading)
    return (
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {t("Loading campaigns…")}
      </p>
    );
  if (error)
    return (
      <p role="alert" className="m-0 text-sm text-destructive">
        {error}
      </p>
    );
  if (!rows.length)
    return (
      <p className="m-0 text-sm text-muted-foreground">
        {t(
          "No campaigns yet. Ask your strategist for a first test in the bar above.",
        )}
      </p>
    );
  return (
    <div className="flex flex-col gap-6">
      {GROUPS.map(({ id, title }) => {
        const group = rows.filter((row) => row.status.group === id);
        if (!group.length) return null;
        return (
          <section
            key={id}
            aria-label={t(title)}
            className="flex flex-col gap-1"
          >
            <h2 className="m-0 text-xs text-muted-foreground">
              {t(title)} · {group.length}
            </h2>
            <ul className="m-0 flex list-none flex-col p-0">
              {group.map((row) => (
                <CampaignRow key={row.id} brandId={brandId} row={row} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
