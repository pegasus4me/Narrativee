"use client";

import { useState } from "react";
import { useLanguage } from "@/app/components/providers/language-context";
import {
  openKitSection,
  pendingIn,
  type BrandKitFindings,
  type KitSectionId,
} from "./brand-kit-findings";
import type { BrandBrainController } from "./useBrandBrain";

const SECTION_ORDER: readonly KitSectionId[] = [
  "images",
  "colors",
  "fonts",
  "directives",
];

/**
 * Counts the website findings left to confirm. Reviewing one by one is the
 * main action because scraped findings can be wrong; confirming all asks first.
 */
export function BrandReviewBanner({
  brain,
  kit,
}: {
  brain: BrandBrainController;
  kit: BrandKitFindings;
}): React.ReactNode {
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const pendingItems = [...kit.colors, ...kit.fonts, ...kit.directives].filter(
    (item) => item.source === "discovery",
  );
  const pendingAssets = kit.assets.filter(
    (asset) => asset.source === "discovery",
  );
  const pending = pendingItems.length + pendingAssets.length;
  if (pending === 0) return null;

  const total =
    kit.assets.length +
    kit.colors.length +
    kit.fonts.length +
    kit.directives.length;
  const confirmed = total - pending;
  const firstSection = SECTION_ORDER.find(
    (section) => pendingIn(kit, section) > 0,
  );

  async function confirmAll() {
    const done = await brain.approveAll(
      pendingItems.map((item) => item.id),
      pendingAssets.map((asset) => asset.id),
    );
    if (done) setConfirming(false);
  }

  return (
    <section
      aria-labelledby="brand-review-title"
      className="mb-7 rounded-xl bg-muted p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="brand-review-title" className="text-sm font-semibold">
            {t(
              pending === 1
                ? "1 finding from your website to review"
                : "{count} findings from your website to review",
            ).replace("{count}", String(pending))}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("{done} of {total} confirmed. Your choices always win.")
              .replace("{done}", String(confirmed))
              .replace("{total}", String(total))}
          </p>
        </div>
        {!confirming && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => firstSection && openKitSection(firstSection)}
              className="h-9 rounded-lg bg-foreground px-3 text-sm font-medium text-background hover:opacity-90"
            >
              {t("Review one by one")}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="h-9 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground"
            >
              {t("Confirm all")}
            </button>
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        className="mt-3 h-1 overflow-hidden rounded-full bg-background"
      >
        <div
          className="h-full rounded-full bg-tertiary transition-[width]"
          style={{ width: `${Math.round((confirmed / total) * 100)}%` }}
        />
      </div>
      {confirming && (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <p className="m-0 flex-1 text-muted-foreground">
            {t(
              "Confirm all {count} findings? They become brand rules your agents follow. Website findings can be wrong.",
            ).replace("{count}", String(pending))}
          </p>
          <button
            type="button"
            disabled={brain.busy}
            onClick={() => void confirmAll()}
            className="h-9 rounded-lg bg-foreground px-3 font-medium text-background hover:opacity-90 disabled:opacity-40"
          >
            {brain.busy ? t("Confirming…") : t("Yes, confirm all")}
          </button>
          <button
            type="button"
            disabled={brain.busy}
            onClick={() => setConfirming(false)}
            className="h-9 rounded-lg px-3 text-muted-foreground hover:text-foreground"
          >
            {t("Cancel")}
          </button>
        </div>
      )}
    </section>
  );
}
