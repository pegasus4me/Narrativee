"use client";

import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";
import { AssetPreview } from "./AssetPreview";
import {
  colorHex,
  openKitSection,
  parseFontRule,
  type BrandKitFindings,
  type KitSectionId,
} from "./brand-kit-findings";
import { useGoogleFontPreview } from "./useGoogleFontPreview";

const MAX_SWATCHES = 6;

/** The brand at a glance: logo, palette, fonts and voice, with gaps called out. Each tile opens its section. */
export function BrandOverview({
  brandId,
  kit,
}: {
  brandId: string;
  kit: BrandKitFindings;
}): React.ReactNode {
  const { t } = useLanguage();
  const logo = kit.assets[0];
  const swatches = kit.colors
    .map(colorHex)
    .filter((hex): hex is string => hex !== null)
    .slice(0, MAX_SWATCHES);
  const fonts = kit.fonts.map(parseFontRule).filter((font) => font.family);
  const voice =
    kit.directives.find((item) => item.category === "voice") ??
    kit.directives[0];
  const filled = [logo, swatches.length, fonts.length, voice].filter(
    Boolean,
  ).length;

  return (
    <section aria-labelledby="brand-overview-title" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="brand-overview-title" className="text-sm font-semibold">
          {t("Your brand at a glance")}
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("{done} of 4 set up").replace("{done}", String(filled))}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label={t("Logo")}
          section="images"
          missing={!logo}
          addLabel={t("Add a logo")}
        >
          {logo && (
            <AssetPreview
              brandId={brandId}
              assetId={logo.id}
              alt={logo.caption || t("Logo")}
              className="h-12 w-full rounded-md object-contain"
            />
          )}
        </Tile>
        <Tile
          label={t("Palette")}
          count={kit.colors.length}
          section="colors"
          missing={swatches.length === 0}
          addLabel={t("Add your colors")}
        >
          <div className="flex flex-wrap gap-1.5">
            {swatches.map((hex) => (
              <span
                key={hex}
                className="size-6 rounded-md ring-1 ring-black/10 dark:ring-white/10"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </Tile>
        <Tile
          label={t("Fonts")}
          count={fonts.length}
          section="fonts"
          missing={fonts.length === 0}
          addLabel={t("Pick your fonts")}
        >
          {fonts[0] && (
            <FontSample
              family={fonts[0].family}
              weight={fonts[0].weight}
              names={fonts.map((font) => font.family)}
            />
          )}
        </Tile>
        <Tile
          label={t("Voice")}
          section="directives"
          missing={!voice}
          addLabel={t("Add your tone")}
        >
          {voice && (
            <p className="m-0 line-clamp-2 text-xs leading-5 text-muted-foreground">
              {voice.content}
            </p>
          )}
        </Tile>
      </div>
    </section>
  );
}

function FontSample({
  family,
  weight,
  names,
}: {
  family: string;
  weight: string;
  names: readonly string[];
}): React.ReactNode {
  useGoogleFontPreview(family, weight);
  return (
    <div>
      <p
        className="m-0 text-2xl leading-none"
        style={{
          fontFamily: `${JSON.stringify(family)}, sans-serif`,
          fontWeight: Number(weight),
        }}
      >
        Aa
      </p>
      <p className="m-0 mt-1 truncate text-xs text-muted-foreground">
        {[...new Set(names)].join(" · ")}
      </p>
    </div>
  );
}

function Tile({
  label,
  count,
  section,
  missing,
  addLabel,
  children,
}: {
  label: string;
  count?: number;
  section: KitSectionId;
  missing: boolean;
  addLabel: string;
  children: ReactNode;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => openKitSection(section)}
      className={`flex min-h-28 flex-col gap-3 rounded-xl p-3 text-left transition-colors ${missing ? "border border-dashed border-border hover:bg-muted" : "bg-muted hover:bg-muted/70"}`}
    >
      <span className="text-xs text-muted-foreground">
        {label}
        {count ? ` · ${count}` : ""}
      </span>
      {missing ? (
        <span className="mt-auto flex items-center gap-1.5 text-sm font-medium">
          <Plus aria-hidden="true" size={15} />
          {addLabel}
          <span className="sr-only">{t("Missing")}</span>
        </span>
      ) : (
        <span className="mt-auto block min-w-0">{children}</span>
      )}
    </button>
  );
}
