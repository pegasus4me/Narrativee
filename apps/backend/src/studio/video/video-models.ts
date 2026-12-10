/** How one treg video endpoint is submitted, polled and read back. */
export type VideoProvider = "replicate" | "minimax";

/** A cheap image-to-video model reached through treg, with its fixed per-clip price. */
export interface VideoModel {
  readonly label: string;
  readonly vendor: string;
  readonly provider: VideoProvider;
  readonly endpointId: string;
  readonly seconds: number;
  /** Treg settles these routes at their table price, so the clip's cost is known before the call. */
  readonly priceMicro: number;
  readonly body: (
    prompt: string,
    firstFrame: string,
  ) => Record<string, unknown>;
}

// Prices from treg's catalog (2026-12-03): Seedance 1 Lite 720p $0.036/s, Hailuo 2.3 Fast 768P 6s $0.19.
export const VIDEO_MODELS = {
  seedance: {
    label: "Seedance 1 Lite",
    vendor: "ByteDance",
    provider: "replicate",
    endpointId: "replicate.video-gen.seedance-1-lite",
    seconds: 5,
    priceMicro: 180_000,
    body: (prompt, firstFrame) => ({
      input: { prompt, image: firstFrame, duration: 5, resolution: "720p" },
    }),
  },
  hailuo: {
    label: "Hailuo 2.3 Fast",
    vendor: "MiniMax",
    provider: "minimax",
    endpointId: "minimax.video-gen.from_image",
    seconds: 6,
    priceMicro: 190_000,
    body: (prompt, firstFrame) => ({
      model: "MiniMax-Hailuo-2.3-Fast",
      first_frame_image: firstFrame,
      prompt,
      duration: 6,
      resolution: "768P",
    }),
  },
} as const satisfies Record<string, VideoModel>;

export type VideoModelId = keyof typeof VIDEO_MODELS;

export const DEFAULT_VIDEO_MODEL: VideoModelId = "seedance";
