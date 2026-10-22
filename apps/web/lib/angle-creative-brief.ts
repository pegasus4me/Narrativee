import type { BrainAsset } from "./api/brand-brain";
import type { CreativeAngle, CreativeRun } from "./api/harness";
import { campaignFormats, type CampaignOutput } from "./studio-outputs";

/** Distinct executions of one approved angle, generated one request at a time. */
export const ANGLE_CREATIVE_VARIANTS = 3;
const ANGLE_CREATIVE_FORMATS = [
  campaignFormats.portrait_1080,
  campaignFormats.square_1080,
] as const;
const COMPETITOR_HIGHLIGHTS = 3;
// campaignGenerationSchema accepts at most five references per request.
const MAX_PRODUCT_PHOTOS = 5;
export const MISSING_PRODUCT_PHOTO =
  "Add a photo of this product in Brand Brain before generating creatives.";
// Enough of the ad copy for the designer to recognise its hook.
const COMPETITOR_TEXT_CHARS = 140;
const ADVERTISER_CHARS = 80;
// The Studio creator route accepts messages up to this length.
const MAX_BRIEF_CHARS = 4000;
// Per-field budgets keep the whole brief under MAX_BRIEF_CHARS with three competitors.
const FIELD_CHARS = {
  title: 150,
  hook: 200,
  message: 400,
  audience: 300,
  problem: 300,
  visualDirection: 900,
  rationale: 500,
} as const;

function clip(text: string, limit: number): string {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > limit ? `${compact.slice(0, limit - 1)}…` : compact;
}

/** A top-ranked competitor ad, summarised for the creation brief. */
export interface CompetitorHighlight {
  readonly advertiser: string;
  readonly signal: string;
  readonly text: string;
}

/**
 * The formats of one variant. The Studio accepts each platform and size once
 * per request, so variants are separate requests, not repeated outputs.
 */
export function angleCreativeOutputs(): CampaignOutput[] {
  return ANGLE_CREATIVE_FORMATS.map(({ id, width, height }) => ({
    platform: "facebook" as const,
    formatId: id,
    width,
    height,
  }));
}

function describeSignal(
  ad: NonNullable<CreativeRun["adRanking"]>["ads"][number],
): string {
  const parts = [
    ad.signal.basis === "eu_reach"
      ? `reach UE ${ad.signal.euReach.toLocaleString("fr-FR")}`
      : null,
    ad.daysRunning !== null ? `${ad.daysRunning} jours de diffusion` : null,
    `${ad.variantCount} variante(s)`,
  ];
  return parts.filter(Boolean).join(", ");
}

/** Brand Brain photos of the selected product, which the Studio requires as references. */
export function productPhotoReferenceIds(
  assets: readonly Pick<BrainAsset, "id" | "productId">[],
  productId: string,
): string[] {
  return assets
    .filter((asset) => asset.productId === productId)
    .slice(0, MAX_PRODUCT_PHOTOS)
    .map(({ id }) => id);
}

/** The research's top-ranked competitor ads, in rank order. */
export function topCompetitorHighlights(
  run: Pick<CreativeRun, "adRanking" | "competitorAds">,
): CompetitorHighlight[] {
  const textById = new Map(
    (run.competitorAds ?? []).map((ad) => [ad.id, ad.text]),
  );
  return (run.adRanking?.ads ?? [])
    .slice(0, COMPETITOR_HIGHLIGHTS)
    .map((ad) => ({
      advertiser: ad.advertiser,
      signal: describeSignal(ad),
      text: clip(textById.get(ad.adId) ?? "", COMPETITOR_TEXT_CHARS),
    }));
}

/** Turns an approved research angle into the creation brief the Studio team executes. */
export function buildAngleCreativeBrief(
  angle: CreativeAngle,
  competitors: readonly CompetitorHighlight[] = [],
  variant = 1,
): string {
  const field = (key: keyof typeof FIELD_CHARS) =>
    clip(angle[key], FIELD_CHARS[key]);
  return [
    `Crée la variante ${variant}/${ANGLE_CREATIVE_VARIANTS} d'une publicité Meta statique pour l'angle validé « ${field("title")} ».`,
    `Accroche à afficher sur l'image : ${field("hook")}`,
    `Message : ${field("message")}`,
    `Audience : ${field("audience")}`,
    `Problème client : ${field("problem")}`,
    `Direction visuelle : ${field("visualDirection")}`,
    `Pourquoi cet angle : ${field("rationale")}`,
    `Cette variante est une exécution visuelle différente des variantes de cet angle déjà créées dans ce projet. Décline-la en 4:5 puis en 1:1 avec la même idée. Garde l'accroche lisible. N'invente ni promotion, ni chiffre, ni témoignage.`,
    ...(competitors.length
      ? [
          "Pubs concurrentes les mieux classées dans la recherche (à ne pas copier : démarque-toi visuellement) :",
          ...competitors.map(
            ({ advertiser, signal, text }, index) =>
              `${index + 1}. ${clip(advertiser, ADVERTISER_CHARS)} (${clip(signal, ADVERTISER_CHARS)})${text ? ` : « ${clip(text, COMPETITOR_TEXT_CHARS)} »` : ""}`,
          ),
        ]
      : []),
  ]
    .join("\n")
    .slice(0, MAX_BRIEF_CHARS);
}
