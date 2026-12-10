import { API_URL } from "../api-config";

/** A connected image-to-video model and its price per clip. */
export interface VideoModelOption {
  readonly id: string;
  readonly label: string;
  readonly vendor: string;
  readonly seconds: number;
  readonly priceUsd: number;
}

/** Lists the video models a creative can be animated with. */
export async function getVideoModels(): Promise<VideoModelOption[]> {
  const response = await fetch(`${API_URL}/studio/projects/video-models`, {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Video models are unavailable.");
  return response.json();
}

/**
 * Animates a generated creative into a short video and returns the new asset id.
 * The server streams JSON lines while the provider works; the last one is the outcome.
 */
export async function animateCreative(
  projectId: string,
  assetId: string,
  model: string,
): Promise<string> {
  const response = await fetch(
    `${API_URL}/studio/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/video`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model }),
    },
  );
  const lines = (await response.text()).trim().split("\n");
  let outcome: { type?: string; videoAssetId?: string; error?: string } = {};
  try {
    outcome = JSON.parse(lines.at(-1) ?? "{}");
  } catch {
    /* A cut stream falls through to the generic error below. */
  }
  if (outcome.type === "done" && outcome.videoAssetId)
    return outcome.videoAssetId;
  throw new Error(
    outcome.error ??
      "The video could not be generated. If it finishes, it will appear here after a refresh.",
  );
}
