import type { MetaAd } from "./meta-ads";

const CODE_PATTERN = /nrv-([0-9a-f]{8})/gi;

/** A Narrativee creative that can be matched against Meta ads. */
export interface MatchableAsset {
  readonly id: string;
}

/** How a creative was tied to an ad; manual links are never produced here. */
export type AutoLinkMethod = "filename" | "code";

/** A creative↔ad pair found automatically. */
export interface CreativeMatch {
  readonly assetId: string;
  readonly adId: string;
  readonly method: AutoLinkMethod;
  /** Meta's hash of the matched image; only known for filename matches. */
  readonly imageHash: string | null;
}

/** Tracking code put in every downloaded file name; Meta keeps that name on the uploaded image. */
export function creativeCode(assetId: string): string {
  return `nrv-${assetId.slice(0, 8).toLowerCase()}`;
}

function codesIn(text: string): string[] {
  return [...text.matchAll(CODE_PATTERN)].map(([code]) => code.toLowerCase());
}

/**
 * Finds which brand creatives each ad uses. Meta's image hash is not a hash of our file,
 * so the uploaded file name (looked up by hash) carries the link; the ad name or URL tags are a fallback.
 */
export function matchAdsToAssets(
  ads: readonly MetaAd[],
  imageNames: ReadonlyMap<string, string>,
  assets: readonly MatchableAsset[],
): CreativeMatch[] {
  const byCode = new Map(
    assets.map((asset) => [creativeCode(asset.id), asset.id]),
  );
  const matches: CreativeMatch[] = [];
  for (const ad of ads) {
    const found = new Map<string, CreativeMatch>();
    for (const imageHash of ad.imageHashes)
      for (const code of codesIn(imageNames.get(imageHash) ?? "")) {
        const assetId = byCode.get(code);
        if (assetId)
          found.set(assetId, {
            assetId,
            adId: ad.id,
            method: "filename",
            imageHash,
          });
      }
    for (const code of codesIn(`${ad.name} ${ad.urlTags}`)) {
      const assetId = byCode.get(code);
      if (assetId && !found.has(assetId))
        found.set(assetId, {
          assetId,
          adId: ad.id,
          method: "code",
          imageHash: null,
        });
    }
    matches.push(...found.values());
  }
  return matches;
}
