import { Router, type Response } from "express";
import { z } from "zod";
import { billingError, asAccessError } from "../../billing/catalog";
import type { AuthRequest } from "../../middleware/auth";
import { requireTrialAccess } from "../../usage/usage.routes";
import { CanvasError } from "../canvas/canvas.service";
import { animateCreative } from "./animate-creative";
import { VideoGenerationError } from "./treg-video";
import {
  DEFAULT_VIDEO_MODEL,
  VIDEO_MODELS,
  type VideoModelId,
} from "./video-models";

const videoModelIds = Object.keys(VIDEO_MODELS) as [
  VideoModelId,
  ...VideoModelId[],
];
const animateSchema = z
  .object({
    model: z.enum(videoModelIds).default(DEFAULT_VIDEO_MODEL),
    direction: z.string().trim().max(500).optional(),
  })
  .strict();

function failureMessage(error: unknown): string {
  if (error instanceof VideoGenerationError || error instanceof CanvasError)
    return error.message;
  if (asAccessError(error)) return asAccessError(error)!.message;
  return "The video could not be generated. You were not charged.";
}

export const videoRouter = Router();

videoRouter.get("/video-models", (_request, response: Response) => {
  response.json(
    videoModelIds.map((id) => ({
      id,
      label: VIDEO_MODELS[id].label,
      vendor: VIDEO_MODELS[id].vendor,
      seconds: VIDEO_MODELS[id].seconds,
      priceUsd: VIDEO_MODELS[id].priceMicro / 1_000_000,
    })),
  );
});

// Streams JSON lines: progress while the provider works, then `done` or `error`.
videoRouter.post(
  "/:id/assets/:assetId/video",
  requireTrialAccess,
  async (request: AuthRequest, response: Response) => {
    const ids = z
      .object({ id: z.string().uuid(), assetId: z.string().uuid() })
      .safeParse(request.params);
    const body = animateSchema.safeParse(request.body ?? {});
    if (!ids.success || !body.success) {
      response.status(400).json({ error: "Invalid video request" });
      return;
    }
    response.status(200).set({
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    });
    const send = (line: Record<string, unknown>) =>
      response.write(`${JSON.stringify(line)}\n`);
    send({ type: "stage", text: "Sending your creative to the video model" });
    try {
      const video = await animateCreative({
        projectId: ids.data.id,
        userId: request.user!.id,
        assetId: ids.data.assetId,
        model: body.data.model,
        direction: body.data.direction,
        onProgress: () =>
          send({ type: "stage", text: "Animating your creative" }),
      });
      send({ type: "done", ...video });
    } catch (error) {
      if (
        !(error instanceof VideoGenerationError || error instanceof CanvasError)
      )
        console.error("Creative video failed", error);
      send({
        type: "error",
        error: failureMessage(error),
        ...billingError(error),
      });
    }
    response.end();
  },
);
