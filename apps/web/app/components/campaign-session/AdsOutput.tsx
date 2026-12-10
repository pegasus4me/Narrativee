"use client";

import type { StudioCreativeSummary } from "@/lib/api/studio";
import CreativeCard from "../studio/CreativeCard";

/** The round's finished ads, as they will look in the feed. */
export default function AdsOutput({
  creatives,
  brandName,
}: {
  creatives: readonly StudioCreativeSummary[];
  brandName?: string;
}): React.ReactNode {
  if (!creatives.length) return null;
  return (
    <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
      {creatives.map((creative) => (
        <CreativeCard
          key={creative.id}
          creative={creative}
          brandName={brandName}
        />
      ))}
    </div>
  );
}
