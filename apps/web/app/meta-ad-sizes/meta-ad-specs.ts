// Single-image ad specs from Meta's Ads Guide, checked 2026-11-07:
// https://www.facebook.com/business/ads-guide/update/image/facebook-feed
// https://www.facebook.com/business/ads-guide/update/image/facebook-story
// https://www.facebook.com/business/ads-guide/update/image/instagram-story
// Only list numbers confirmed on those pages; re-check them when Meta updates the guide.

/** Recommended specs for one ad placement. */
export interface PlacementSpec {
  readonly placement: string;
  readonly ratio: string;
  readonly size: string;
  readonly minWidth: string;
  readonly primaryText: string;
  readonly headline: string;
  readonly source: string;
}

export const SPECS_CHECKED_ON = "November 2026";

export const PLACEMENT_SPECS = [
  {
    placement: "Facebook Feed",
    ratio: "4:5",
    size: "1440 × 1800 px",
    minWidth: "600 px",
    primaryText: "50–150 characters",
    headline: "27 characters",
    source: "https://www.facebook.com/business/ads-guide/update/image/facebook-feed",
  },
  {
    placement: "Facebook Stories",
    ratio: "9:16",
    size: "1440 × 2560 px",
    minWidth: "500 px",
    primaryText: "125 characters",
    headline: "40 characters",
    source: "https://www.facebook.com/business/ads-guide/update/image/facebook-story",
  },
  {
    placement: "Instagram Stories",
    ratio: "9:16",
    size: "1440 × 2560 px",
    minWidth: "500 px",
    primaryText: "125 characters",
    headline: "Not listed",
    source: "https://www.facebook.com/business/ads-guide/update/image/instagram-story",
  },
] as const satisfies readonly PlacementSpec[];

/** Share of a 9:16 Story image to keep free of text and logos, per Meta. */
export const STORY_SAFE_ZONE = { topPercent: 14, bottomPercent: 35, sidePercent: 6 } as const;
