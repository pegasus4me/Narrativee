"use client";

import { projectImageUrl } from "@/lib/api/studio-canvas";
import { splitCreativeName } from "@/lib/creative-name";
import type { StudioCreativeSummary } from "@/lib/api/studio";

/** A generated creative as a small square preview; picking it makes the Studio prompt retouch it. */
export default function CreativeThumbnail({
  creative,
  isSelected,
  onSelect,
}: {
  creative: StudioCreativeSummary;
  isSelected: boolean;
  onSelect: () => void;
}): React.ReactNode {
  const { title } = splitCreativeName(creative.name);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      title={`${title} · ${creative.width} × ${creative.height}`}
      className={`block size-16 shrink-0 overflow-hidden rounded-lg border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-20 ${isSelected ? "border-primary ring-2 ring-primary" : "border-border"}`}
    >
      <img
        src={projectImageUrl(creative.projectId, creative.assetId)}
        alt={title}
        crossOrigin="use-credentials"
        loading="lazy"
        className="size-full object-cover"
      />
    </button>
  );
}
