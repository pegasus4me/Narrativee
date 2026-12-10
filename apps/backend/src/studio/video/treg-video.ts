import { setTimeout as sleep } from "node:timers/promises";
import { normalizePublicUrl } from "../../analysis/url-policy";
import type { VideoModel, VideoProvider } from "./video-models";

const TREG_URL = "https://treg.to/call";
const REQUEST_TIMEOUT_MS = 60_000;
const FIRST_POLL_DELAY_MS = 20_000;
const POLL_INTERVAL_MS = 10_000;
// Providers report 1-5 minutes per clip; past this the task is treated as lost.
const MAX_WAIT_MS = 12 * 60_000;
const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

export class VideoGenerationError extends Error {}

/** Where a provider task stands, read from its status response. */
export type TaskState =
  | { readonly status: "running" }
  | { readonly status: "failed"; readonly reason: string }
  | { readonly status: "done"; readonly videoUrl: string }
  | { readonly status: "done"; readonly fileId: string };

/** The submitted task and what treg charged for it. */
export interface SubmittedVideo {
  readonly taskId: string;
  readonly costMicro: number;
  readonly callId: string | null;
}

interface TregContext {
  readonly token: string;
  /** Labels the call in treg's activity by customer and brand. */
  readonly meta: string;
}

async function tregJson(
  context: TregContext,
  path: string,
  init: RequestInit & { idempotencyKey?: string; maxCostMicro?: number } = {},
): Promise<{ body: unknown; response: Response }> {
  const headers: Record<string, string> = {
    "X-Treg-Token": context.token,
    "X-Treg-Meta": context.meta,
  };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  if (init.maxCostMicro)
    headers["X-Treg-Route-Max-Cost"] = String(init.maxCostMicro / 1_000_000);
  const response = await fetch(`${TREG_URL}/${path}`, {
    method: init.method ?? "GET",
    body: init.body,
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok)
    throw new VideoGenerationError(
      `The video provider refused the request (HTTP ${response.status}).`,
    );
  return { body, response };
}

function field(value: unknown, key: string): unknown {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

/** Reads the provider's task id from its submission answer. */
export function readTaskId(provider: VideoProvider, body: unknown): string {
  const id = field(body, provider === "replicate" ? "id" : "task_id");
  if (typeof id !== "string" || !id)
    throw new VideoGenerationError("The video provider returned no task.");
  return id;
}

/** Reads a provider status answer into one of running, failed or done. */
export function readTaskState(
  provider: VideoProvider,
  body: unknown,
): TaskState {
  const status = String(field(body, "status") ?? "");
  if (provider === "replicate") {
    if (status === "succeeded") {
      const output = field(body, "output");
      const url = Array.isArray(output) ? output[0] : output;
      if (typeof url !== "string")
        return { status: "failed", reason: "The finished task had no video." };
      return { status: "done", videoUrl: url };
    }
    if (["failed", "canceled"].includes(status))
      return {
        status: "failed",
        reason: String(field(body, "error") ?? "The provider failed the task."),
      };
    return { status: "running" };
  }
  if (status === "Success") {
    const fileId = field(body, "file_id");
    if (typeof fileId !== "string" && typeof fileId !== "number")
      return { status: "failed", reason: "The finished task had no video." };
    return { status: "done", fileId: String(fileId) };
  }
  if (status === "Fail")
    return { status: "failed", reason: "The provider failed the task." };
  return { status: "running" };
}

/** Submits one image-to-video task; treg reserves its table price and refunds a failed task. */
export async function submitVideo(
  context: TregContext,
  model: VideoModel,
  prompt: string,
  firstFrame: string,
  idempotencyKey: string,
): Promise<SubmittedVideo> {
  const { body, response } = await tregJson(context, model.endpointId, {
    method: "POST",
    body: JSON.stringify(model.body(prompt, firstFrame)),
    idempotencyKey,
    maxCostMicro: model.priceMicro,
  });
  const costMicro = Number(response.headers.get("X-Treg-Cost-Micro") ?? 0);
  if (
    !Number.isSafeInteger(costMicro) ||
    costMicro < 0 ||
    costMicro > model.priceMicro
  )
    throw new VideoGenerationError("Video usage could not be reconciled.");
  return {
    taskId: readTaskId(model.provider, body),
    costMicro,
    callId: response.headers.get("X-Treg-Call-Id"),
  };
}

// Provider paths through treg, relative to each provider's own API base.
function statusPath(provider: VideoProvider, taskId: string): string {
  const id = encodeURIComponent(taskId);
  return provider === "replicate"
    ? `replicate/predictions/${id}`
    : `minimax/v1/query/video_generation?task_id=${id}`;
}

async function videoUrlOf(
  context: TregContext,
  state: Extract<TaskState, { status: "done" }>,
): Promise<string> {
  if ("videoUrl" in state) return state.videoUrl;
  const { body } = await tregJson(
    context,
    `minimax/v1/files/retrieve?file_id=${encodeURIComponent(state.fileId)}`,
  );
  const url = field(field(body, "file"), "download_url");
  if (typeof url !== "string")
    throw new VideoGenerationError("The finished video could not be fetched.");
  return url;
}

/** Waits for the task to finish and returns the provider's video URL. */
export async function awaitVideo(
  context: TregContext,
  provider: VideoProvider,
  taskId: string,
  onPoll: () => void,
): Promise<string> {
  const deadline = Date.now() + MAX_WAIT_MS;
  await sleep(FIRST_POLL_DELAY_MS);
  while (Date.now() < deadline) {
    onPoll();
    const { body } = await tregJson(context, statusPath(provider, taskId));
    const state = readTaskState(provider, body);
    if (state.status === "failed") throw new VideoGenerationError(state.reason);
    if (state.status === "done") return videoUrlOf(context, state);
    await sleep(POLL_INTERVAL_MS);
  }
  throw new VideoGenerationError("The video took too long to generate.");
}

/** True when the bytes start like an MP4 or QuickTime file (an `ftyp` box). */
export function isMp4(bytes: Uint8Array): boolean {
  return (
    bytes.length > 12 &&
    Buffer.from(bytes.subarray(4, 8)).toString("latin1") === "ftyp"
  );
}

/** Downloads the finished clip; provider links expire within hours, so it is kept in our storage. */
export async function downloadVideo(url: string): Promise<Buffer> {
  const response = await fetch(normalizePublicUrl(url), {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok)
    throw new VideoGenerationError(
      "The finished video could not be downloaded.",
    );
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_VIDEO_BYTES || !isMp4(bytes))
    throw new VideoGenerationError("The provider returned an unusable video.");
  return bytes;
}
