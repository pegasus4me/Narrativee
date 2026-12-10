import type { BrainAsset } from "./api/brand-brain";
import { campaignFormats, type CampaignOutput } from "./studio-outputs";
import brief from "../../backend/src/studio/harness/angle-ad-brief";

// Pure wire code shared with the server, which makes a finished test's ads the same way.
export const {
  MAX_GENERATION_REFERENCES,
  angleVariationOffset,
  buildAngleCreativeBrief,
  candidatesForAngle,
  referenceAdCandidates,
  referenceImageUrl,
} = brief;
export type {
  CompetitorHighlight,
  ReferenceAd,
} from "../../backend/src/studio/harness/angle-ad-brief";
import type { ReferenceAd } from "../../backend/src/studio/harness/angle-ad-brief";

/** One image per approved angle, in the formats the user picks (4:5 by default). */
export const ANGLE_CREATIVE_VARIANTS = 1;
const ANGLE_CREATIVE_FORMATS = [campaignFormats.portrait_1080] as const;
/** Reference ads a user can pick; the rest of the five go to product photos. */
export const MAX_REFERENCE_ADS = 2;
export const MISSING_PRODUCT_PHOTO =
  "Add a photo of this product in Brand Brain before generating creatives.";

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
