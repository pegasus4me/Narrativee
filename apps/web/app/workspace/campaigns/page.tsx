"use client";

import HomeCampaignList from "@/app/components/home/HomeCampaignList";
import { HomePromptBar } from "@/app/components/home";
import { useBrands } from "@/app/components/workspace/BrandProvider";

/** Home: the strategist prompt bar, then each campaign as a plain line. */
export default function HomePage(): React.ReactNode {
  const { active } = useBrands();
  if (!active || active.provisional) return null;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-6 px-6 py-8 md:px-10">
      <HomePromptBar key={`prompt-${active.id}`} brandId={active.id} />
      <HomeCampaignList key={active.id} brandId={active.id} />
    </div>
  );
}
