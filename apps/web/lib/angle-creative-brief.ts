import type { BrainAsset } from "./api/brand-brain";
import type { CreativeAngle, CreativeRun } from "./api/harness";
import { campaignFormats, type CampaignOutput } from "./studio-outputs";

type CompetitorAd = NonNullable<CreativeRun["competitorAds"]>[number];

/** One image per approved angle, in the formats the user picks (4:5 by default). */
export const ANGLE_CREATIVE_VARIANTS = 1;
const ANGLE_CREATIVE_FORMATS = [campaignFormats.portrait_1080] as const;
// campaignGenerationSchema accepts at most five references per request.
export const MAX_GENERATION_REFERENCES = 5;
/** Reference ads a user can pick; the rest of the five go to product photos. */
export const MAX_REFERENCE_ADS = 2;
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

// Without a concrete composition per variant the team repeats one layout (pack beside a bowl).
const COMPOSITIONS = [
  "gros plan macro sur le produit ou sa texture, sans emballage visible, texte large et graphique",
  "scène de vie réelle avec une personne ou un animal en action, prise de vue spontanée, lumière naturelle",
  "composition typographique : l'accroche domine l'image, le produit est petit ou partiel, aplats de couleur franche",
  "vue du dessus en flat-lay sur un décor inattendu, objets du quotidien autour du produit",
  "avant / après ou comparaison en deux zones, avec un fond contrasté",
  "style témoignage ou capture d'écran natif de réseau social, cadrage vertical brut, peu retouché",
] as const;

/** A stable number per angle, so each angle starts from a different composition and reference. */
export function angleVariationOffset(angleId: string): number {
  return [...angleId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function clip(text: string, limit: number): string {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > limit ? `${compact.slice(0, limit - 1)}…` : compact;
}

/** A reference ad, summarised for the creation brief. */
export interface CompetitorHighlight {
  readonly advertiser: string;
  readonly signal: string;
  readonly text: string;
}

/** A ranked research ad whose image can be attached as a style reference. */
export interface ReferenceAd extends CompetitorHighlight {
  readonly adId: string;
  readonly imageUrl: string;
}

/** A reference picked for generation: a research ad still to import, or an already imported image. */
export type AngleReference =
  | { readonly source: "research"; readonly ad: ReferenceAd }
  | {
      readonly source: "imported";
      readonly id: string;
      readonly advertiser: string;
    };

/**
 * The default format of an angle's image. The Studio accepts each platform and size once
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
    .slice(0, MAX_GENERATION_REFERENCES)
    .map(({ id }) => id);
}

/** The ad's image, or null when it only has a video. */
export function referenceImageUrl(
  ad: Pick<CompetitorAd, "format" | "media">,
): string | null {
  // Video ads list their preview image first, then the video itself.
  if (ad.format === "VIDEO" && ad.media.length < 2) return null;
  return ad.media[0] ?? null;
}

/** Research ads with an image, in ranking order; unranked ads follow. */
export function referenceAdCandidates(
  run: Pick<CreativeRun, "adRanking" | "competitorAds">,
): ReferenceAd[] {
  const ranking = new Map(
    (run.adRanking?.ads ?? []).map((entry) => [entry.adId, entry]),
  );
  const position = (id: string) =>
    ranking.get(id)?.rank ?? Number.POSITIVE_INFINITY;
  return [...(run.competitorAds ?? [])]
    .sort((a, b) => position(a.id) - position(b.id))
    .flatMap((ad) => {
      const imageUrl = referenceImageUrl(ad);
      const entry = ranking.get(ad.id);
      return imageUrl
        ? [
            {
              adId: ad.id,
              imageUrl,
              advertiser: ad.advertiser,
              signal: entry ? describeSignal(entry) : "",
              text: clip(ad.text, COMPETITOR_TEXT_CHARS),
            },
          ]
        : [];
    });
}

/** Turns an approved research angle into the creation brief the Studio team executes. */
export function buildAngleCreativeBrief(
  angle: CreativeAngle,
  references: readonly CompetitorHighlight[] = [],
): string {
  const field = (key: keyof typeof FIELD_CHARS) =>
    clip(angle[key], FIELD_CHARS[key]);
  return [
    `Crée une publicité Meta statique pour l'angle validé « ${field("title")} ».`,
    `Accroche à afficher sur l'image : ${field("hook")}`,
    `Message : ${field("message")}`,
    `Audience : ${field("audience")}`,
    `Problème client : ${field("problem")}`,
    `Direction visuelle : ${field("visualDirection")}`,
    `Pourquoi cet angle : ${field("rationale")}`,
    `Composition imposée : ${COMPOSITIONS[angleVariationOffset(angle.id) % COMPOSITIONS.length]}. Elle doit être visiblement différente (cadrage, décor, couleurs, place du texte) des créations déjà faites pour les autres angles du projet : n'en reprends pas la mise en page. Décline la même idée dans chaque format demandé. Garde l'accroche lisible. N'invente ni promotion, ni chiffre, ni témoignage.`,
    ...(references.length
      ? [
          "Pubs de référence jointes en images de style : reprends leur composition, leur cadrage, leur hiérarchie, leur lumière et leur ambiance, appliqués à notre produit et à cet angle. Ne reprends jamais leur marque, leur logo, leur monogramme, leur motif signature, leur produit, leurs promesses ni leur texte. Dans le concept, cite l'annonceur de la référence suivie.",
          ...references.map(
            ({ advertiser, signal, text }, index) =>
              `${index + 1}. ${clip(advertiser, ADVERTISER_CHARS)}${signal ? ` (${clip(signal, ADVERTISER_CHARS)})` : ""}${text ? ` : « ${clip(text, COMPETITOR_TEXT_CHARS)} »` : ""}`,
          ),
        ]
      : []),
  ]
    .join("\n")
    .slice(0, MAX_BRIEF_CHARS);
}
