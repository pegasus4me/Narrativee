"use client";

import {
  HomeCampaignList,
  HomePromptBar,
  PerformanceSummary,
  StrategistBlock,
  WeeklyHeadline,
} from "@/app/components/home";
import { useBrands } from "@/app/components/workspace/BrandProvider";

const BRAND_SCOPE = { kind: "brand" } as const;
const RESULTS_DAYS = 30;

/** Home: this week's headline and the prompt bar, what the strategist's ads earned, the campaigns as the strategist runs them, then the tests it proposes. */
export default function HomePage(): React.ReactNode {
  const { active } = useBrands();
  if (!active || active.provisional) return null;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-8 px-6 py-8 md:px-10">
      <div className="mx-auto flex min-h-[30vh] w-full max-w-2xl flex-col justify-end">
        <WeeklyHeadline key={`headline-${active.id}`} brandId={active.id} />
        <HomePromptBar key={`prompt-${active.id}`} brandId={active.id} />
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
        <PerformanceSummary
          key={`results-${active.id}`}
          brandId={active.id}
          scope={BRAND_SCOPE}
          days={RESULTS_DAYS}
          title="Ads made by your strategist"
        />
        <HomeCampaignList key={`campaigns-${active.id}`} brandId={active.id} />
        <StrategistBlock key={`strategist-${active.id}`} brandId={active.id} />
      </div>
    </div>
  );
}
