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
  /** Identical ads Meta groups under this one (its collation count). */
  copies?: number;
  /** Meta's display format, such as VIDEO, IMAGE, DCO or DPA. */
  format?: string | null;
  landingUrl?: string | null;
  cta?: string | null;
  /** True when Meta labels it a paid partnership (creator or branded content). */
  isPartnership?: boolean;
}

export class AdReferenceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
