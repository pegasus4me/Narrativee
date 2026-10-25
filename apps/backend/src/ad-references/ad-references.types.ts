export interface AdReference {
  id: string;
  advertiser: string;
  /** The advertiser's Facebook page, when the provider reports it. */
  pageId?: string | null;
  text: string;
  imageUrl: string | null;
  videoUrl: string | null;
  sourceUrl: string;
  active: boolean;
  startedAt?: string | null;
  /** Last delivery day; null while Meta reports no scheduled end. */
  endedAt?: string | null;
  /** Unique EU accounts reached, published by Meta under the DSA (EU-delivered ads only). */
  euReach?: number | null;
  /** Meta surfaces the ad runs on, such as FACEBOOK or INSTAGRAM. */
  platforms?: readonly string[];
}

export class AdReferenceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
