import type { BrainAsset, BrainItem, BrandBrain } from "@/lib/api/brand-brain";

/** The Brand Brain kit split into the groups the kit view shows. */
export interface BrandKitFindings {
  readonly assets: readonly BrainAsset[];
  readonly colors: readonly BrainItem[];
  readonly fonts: readonly BrainItem[];
  readonly directives: readonly BrainItem[];
}

/** The kit sections, in page order; each has a matching `<details>` id. */
export type KitSectionId = "images" | "colors" | "fonts" | "directives";

const HEX_AT_END = /#[0-9a-fA-F]{6}$/;
const FONT_RULE = /^([^:]+): (.+?)(?: \(weight (\d{3})\))?$/;

/** Groups the brain's brand rules the way the kit view lays them out. */
export function brandKitFindings(data: BrandBrain | null): BrandKitFindings {
  const rules = data?.items.filter((item) => item.kind === "rule") ?? [];
  return {
    assets:
      data?.assets.filter(
        (asset) => asset.kind === "rule" && !asset.productId,
      ) ?? [],
    colors: rules.filter((item) => item.category === "color"),
    fonts: rules.filter((item) => item.category === "typography"),
    directives: rules.filter(
      (item) =>
        !["color", "typography"].includes(item.category) &&
        !item.sourceKey?.startsWith("business:"),
    ),
  };
}

/** Website findings in one kit section that the user has not confirmed yet. */
export function pendingIn(
  kit: BrandKitFindings,
  section: KitSectionId,
): number {
  const entries: readonly { source: "user" | "discovery" }[] = {
    images: kit.assets,
    colors: kit.colors,
    fonts: kit.fonts,
    directives: kit.directives,
  }[section];
  return entries.filter((entry) => entry.source === "discovery").length;
}

/** The hex value at the end of a color rule such as "Primary: #18181B". */
export function colorHex(item: BrainItem): string | null {
  return item.content.match(HEX_AT_END)?.[0] ?? null;
}

/** Role, family and weight of a font rule such as "Headings: Inter (weight 600)". */
export function parseFontRule(item: BrainItem): {
  role: string | null;
  family: string;
  weight: string;
} {
  const match = item.content.match(FONT_RULE);
  return {
    role: match?.[1] ?? null,
    family: match?.[2] ?? "",
    weight: match?.[3] ?? "400",
  };
}

/** Opens a kit section and scrolls it into view. */
export function openKitSection(section: KitSectionId): void {
  const details = document.getElementById(`brand-kit-${section}`);
  if (!(details instanceof HTMLDetailsElement)) return;
  details.open = true;
  details.scrollIntoView({ behavior: "smooth", block: "start" });
}
