"use client";
import { projectImageUrl } from "@/lib/api/studio-canvas";
import { splitCreativeName } from "@/lib/creative-name";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import MetaAdPreview from "./MetaAdPreview";
import FavoriteCreativeButton from "./FavoriteCreativeButton";

const PLATFORM_LOGO_SRC = {
  facebook: "/platform-logos/facebook.svg",
} as const;

/**
 * One generated creative, edge to edge at its own aspect ratio. With Meta ad
 * text it is framed as the feed ad people will actually see.
 */
export default function CreativeCard({
  creative,
  brandName,
  onFavoriteChange,
}: {
  creative: StudioCreativeSummary;
  brandName?: string;
  onFavoriteChange?: (isFavorite: boolean) => void;
}) {
  const { platform, title } = splitCreativeName(creative.name);
  const image = (
    <img
      src={projectImageUrl(creative.projectId, creative.assetId)}
      alt={title}
      crossOrigin="use-credentials"
      style={{ aspectRatio: `${creative.width} / ${creative.height}` }}
      className="block w-full bg-muted object-cover"
    />
  );
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-background">
      {creative.adCopy ? (
        <MetaAdPreview
          adCopy={creative.adCopy}
          brandName={brandName ?? creative.projectTitle}
          image={image}
        />
      ) : (
        image
      )}
      <figcaption className="flex items-center gap-2 border-t border-border px-3 py-2">
        {platform && !creative.adCopy && (
          <img
            src={PLATFORM_LOGO_SRC[platform]}
            alt="Facebook"
            className="size-4 shrink-0"
          />
        )}
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {title}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {creative.width} × {creative.height}
        </span>
        <FavoriteCreativeButton
          assetId={creative.assetId}
          initialFavorite={creative.isFavorite ?? false}
          onChange={onFavoriteChange}
        />
      </figcaption>
    </figure>
  );
}
