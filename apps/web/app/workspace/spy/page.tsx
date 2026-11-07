"use client";

import { useBrands } from "@/app/components/workspace/BrandProvider";
import { useLanguage } from "@/app/components/providers/language-context";
import CompetitorAdCard from "./CompetitorAdCard";
import { useCompetitorAds } from "./useCompetitorAds";

/** Lists the competitor ads autopilot spying found, newest first. */
export default function SpyPage(): React.ReactNode {
  const { t } = useLanguage();
  const { active, loading: isBrandLoading, error: brandError } = useBrands();
  const brandId = active && !active.provisional ? active.id : null;
  const { finds, isLoading, error } = useCompetitorAds(brandId);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6 px-6 py-8 md:px-10">
      {isBrandLoading || isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("Loading competitor ads…")}
        </p>
      ) : brandError || error ? (
        <p role="alert" className="text-sm text-destructive">
          {brandError || error}
        </p>
      ) : !brandId ? (
        <p className="text-sm text-muted-foreground">
          {t("Select or create a brand to see what its competitors launch.")}
        </p>
      ) : !finds.length ? (
        <p className="max-w-xl text-sm text-muted-foreground">
          {t(
            "No competitor ads found yet. While spying is on, your agent checks the Meta ads of the competitors saved in Brand Brain twice a day and lists each new one here. Competitors need a Meta page ID.",
          )}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {finds.map((find) => (
            <CompetitorAdCard key={find.id} find={find} />
          ))}
        </div>
      )}
    </div>
  );
}
