"use client";

import type { ReactNode } from "react";
import {
  ChevronDown,
  Image,
  Palette,
  Type,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";
import { BrandBrainImages } from "./BrandBrainImages";
import { BrandBrainPalette } from "./BrandBrainPalette";
import { BrandBrainTypography } from "./BrandBrainTypography";
import { BrandBrainNotes } from "./BrandBrainNotes";
import { BrandOverview } from "./BrandOverview";
import { BrandReviewBanner } from "./BrandReviewBanner";
import {
  brandKitFindings,
  colorHex,
  pendingIn,
  type KitSectionId,
} from "./brand-kit-findings";
import type { BrandBrainController } from "./useBrandBrain";

export function BrandKit({
  brain,
  brandId,
  mode = "all",
  onPendingImageChange,
}: {
  brain: BrandBrainController;
  brandId: string;
  mode?: "all" | "review" | "materials";
  onPendingImageChange?: (pending: boolean) => void;
}) {
  const { t } = useLanguage();
  const kit = brandKitFindings(brain.data);

  return (
    <div>
      {mode === "all" && (
        <>
          <BrandReviewBanner brain={brain} kit={kit} />
          <BrandOverview brandId={brandId} kit={kit} />
        </>
      )}
      <div className="divide-y divide-border">
        {mode !== "materials" && (
          <p className="pb-5 text-xs leading-5 text-muted-foreground">
            {t(
              "Website findings are a starting point, not approved identity. Confirm useful rules, or archive and replace anything incorrect. Your choices take priority.",
            )}
          </p>
        )}
        {mode !== "review" && (
          <KitSection
            id="images"
            title={t("Logos & images")}
            description={t(
              "Your brand assets, website references, and photography.",
            )}
            icon={Image}
            count={kit.assets.length}
            pending={pendingIn(kit, "images")}
            defaultOpen
          >
            <BrandBrainImages
              brain={brain}
              brandId={brandId}
              purpose="brand"
              onPendingChange={onPendingImageChange}
            />
          </KitSection>
        )}
        {mode !== "materials" && (
          <>
            <KitSection
              id="colors"
              title={t("Color palette")}
              description={t("Your primary, accent, and background colors.")}
              icon={Palette}
              count={kit.colors.length}
              pending={pendingIn(kit, "colors")}
              defaultOpen={mode === "review"}
              preview={
                kit.colors.length > 0 && (
                  <div className="flex gap-1.5">
                    {kit.colors.slice(0, 5).map((item) => (
                      <span
                        key={item.id}
                        className="size-5 rounded border border-black/10 dark:border-white/10"
                        style={{
                          backgroundColor: colorHex(item) ?? "transparent",
                        }}
                      />
                    ))}
                  </div>
                )
              }
            >
              <BrandBrainPalette brain={brain} />
            </KitSection>
            <KitSection
              id="fonts"
              title={t("Typography")}
              description={t(
                "Google Fonts for headings, body text, and accents.",
              )}
              icon={Type}
              count={kit.fonts.length}
              pending={pendingIn(kit, "fonts")}
            >
              <BrandBrainTypography brain={brain} />
            </KitSection>
            <KitSection
              id="directives"
              title={t("Brand context & directives")}
              description={t(
                "Website understanding, voice, and the rules you want to keep consistent.",
              )}
              icon={SlidersHorizontal}
              count={kit.directives.length}
              pending={pendingIn(kit, "directives")}
            >
              <BrandBrainNotes
                brain={brain}
                kind="rule"
                categories={["identity", "imagery", "voice", "layout", "other"]}
                placeholder={t(
                  "e.g. Keep compositions spacious and the tone warm.",
                )}
                buttonLabel={t("Save directive")}
              />
            </KitSection>
          </>
        )}
      </div>
    </div>
  );
}

function KitSection({
  id,
  title,
  description,
  icon: Icon,
  count,
  pending,
  preview,
  defaultOpen,
  children,
}: {
  id: KitSectionId;
  title: string;
  description: string;
  icon: LucideIcon;
  count: number;
  pending: number;
  preview?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <details
      id={`brand-kit-${id}`}
      name="brand-kit"
      open={defaultOpen}
      className="group/section scroll-mt-6"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 py-5 [&::-webkit-details-marker]:hidden">
        <Icon
          size={18}
          strokeWidth={1.6}
          className="shrink-0 text-muted-foreground"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        {preview}
        {pending > 0 && (
          <span className="rounded-full bg-tertiary/15 px-2 py-0.5 text-xs font-medium text-tertiary">
            {t("{count} to review").replace("{count}", String(pending))}
          </span>
        )}
        {count > 0 && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {count}
          </span>
        )}
        <ChevronDown
          size={16}
          className="shrink-0 text-muted-foreground transition-transform group-open/section:rotate-180"
        />
      </summary>
      <div className="pb-6 pt-1 sm:pl-8">{children}</div>
    </details>
  );
}
