import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import sharp from "sharp";
import { db } from "../../auth/auth";
import { studioAsset } from "../../auth/schema/schema";
import { readAsset, removeAsset, uploadAsset } from "../../Brand/brand-brain/storage";
import { recordCall, reserve } from "../../usage/ledger";
import { billable, usageContext } from "../../usage/operations";
import { CanvasError, requireCanvasProject } from "../canvas/canvas.service";
import { VIDEO_MODELS, type VideoModelId } from "./video-models";
import {
  awaitVideo,
  downloadVideo,
  submitVideo,
  VideoGenerationError,
} from "./treg-video";

const FIRST_FRAME_MAX_SIDE = 1280;
const BASE_PROMPT =
  "Subtle, premium motion for a paid social ad. Slow camera push-in and gentle ambient movement. Keep the product, logo and every word of text sharp, unchanged and legible. No new text, no cuts.";

/** What the owner asked to animate. */
export interface AnimateCreativeRequest {
  readonly projectId: string;
  readonly userId: string;
  readonly assetId: string;
  readonly model: VideoModelId;
  /** Optional motion direction added to the base prompt. */
  readonly direction?: string;
  /** Called while the provider works, so the response stream stays open. */
  readonly onProgress: () => void;
}

/** The stored clip, served from the project's asset route. */
export interface AnimatedCreative {
  readonly videoAssetId: string;
  readonly model: VideoModelId;
}

async function readSourceImage(projectId: string, assetId: string) {
  const [asset] = await db
    .select()
    .from(studioAsset)
    .where(
      and(
        eq(studioAsset.id, assetId),
        eq(studioAsset.projectId, projectId),
        eq(studioAsset.source, "generated"),
        isNull(studioAsset.animatedFrom),
      ),
    );
  if (!asset || !asset.mimeType.startsWith("image/"))
    throw new CanvasError(404, "Creative image not found");
  return asset;
}

// Providers fetch the first frame themselves; a data URL avoids exposing our storage.
async function firstFrameDataUrl(objectKey: string): Promise<string> {
  const jpeg = await sharp(await readAsset(objectKey))
    .resize(FIRST_FRAME_MAX_SIDE, FIRST_FRAME_MAX_SIDE, { fit: "inside" })
    .jpeg({ quality: 88 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

async function storeVideo(
  source: typeof studioAsset.$inferSelect,
  brandId: string,
  bytes: Buffer,
): Promise<string> {
  const id = randomUUID();
  const objectKey = `${brandId}/studio/${source.projectId}/${id}.mp4`;
  await uploadAsset(objectKey, bytes, "video/mp4");
  try {
    await db.insert(studioAsset).values({
      id,
      projectId: source.projectId,
      objectKey,
      mimeType: "video/mp4",
      bytes: bytes.length,
      width: source.width,
      height: source.height,
      source: "generated",
      animatedFrom: source.id,
    });
  } catch (error) {
    await removeAsset(objectKey).catch(() => undefined);
    throw error;
  }
  return id;
}

/** Bills one provider task to the running operation; a failed operation refunds the customer. */
async function meteredSubmit(
  model: (typeof VIDEO_MODELS)[VideoModelId],
  submit: (idempotencyKey: string) => ReturnType<typeof submitVideo>,
) {
  const operationId = usageContext.getStore()?.operationId;
  if (!operationId) throw new Error("A video operation is required.");
  const reservation = await reserve(
    operationId,
    `treg:${model.endpointId}`,
    { priceMicro: model.priceMicro, source: "https://treg.to/integrate.md" },
    model.priceMicro,
  );
  try {
    const submitted = await submit(`narrativee:video:${operationId}`);
    await recordCall(reservation, submitted.costMicro, {
      tregCallId: submitted.callId,
    });
    return submitted;
  } catch (error) {
    // Unknown outcomes are overhead in the credit ledger, never a customer charge.
    await recordCall(reservation, 0, { costUnknown: true });
    throw error;
  }
}

/** Animates one generated static creative into a short video and stores it beside the image. */
export async function animateCreative(
  request: AnimateCreativeRequest,
): Promise<AnimatedCreative> {
  const token = process.env.TREG_TOKEN;
  if (!token)
    throw new VideoGenerationError(
      "Video generation is not configured on this server (TREG_TOKEN).",
    );
  const project = await requireCanvasProject(request.projectId, request.userId);
  const source = await readSourceImage(request.projectId, request.assetId);
  const model = VIDEO_MODELS[request.model];
  const prompt = request.direction?.trim()
    ? `${BASE_PROMPT} Motion direction: ${request.direction.trim()}`
    : BASE_PROMPT;
  const context = {
    token,
    meta: `customer=${request.userId}, workspace=${project.brandId}`,
  };
  return billable(request.userId, "creative_video", async () => {
    const firstFrame = await firstFrameDataUrl(source.objectKey);
    const { taskId } = await meteredSubmit(model, (key) =>
      submitVideo(context, model, prompt, firstFrame, key),
    );
    const url = await awaitVideo(
      context,
      model.provider,
      taskId,
      request.onProgress,
    );
    const videoAssetId = await storeVideo(
      source,
      project.brandId,
      await downloadVideo(url),
    );
    return { videoAssetId, model: request.model };
  });
}
