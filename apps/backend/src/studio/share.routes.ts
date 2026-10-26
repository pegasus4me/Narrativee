import { Router } from "express";
import { z } from "zod";
import { readSharedCampaign, readSharedImage } from "./campaign-share.service";

const assetIdSchema = z.string().uuid();

/** Public, read-only access to shared campaigns. No auth: the token is the only key. */
export function createShareRouter(): Router {
  const router = Router();

  router.get("/:token", async (request, response) => {
    try {
      const campaign = await readSharedCampaign(request.params.token);
      if (!campaign) {
        response.status(404).json({ error: "This link is not available" });
        return;
      }
      response.setHeader("Cache-Control", "no-store");
      response.json(campaign);
    } catch (error) {
      console.error("Could not open shared campaign:", error);
      response.status(500).json({ error: "Could not open the campaign" });
    }
  });

  router.get("/:token/assets/:assetId", async (request, response) => {
    const assetId = assetIdSchema.safeParse(request.params.assetId);
    if (!assetId.success) {
      response.status(400).json({ error: "Invalid image ID" });
      return;
    }
    try {
      const image = await readSharedImage(request.params.token, assetId.data);
      if (!image) {
        response.status(404).json({ error: "Image not found" });
        return;
      }
      response.set({
        "Content-Type": image.mimeType,
        // no-store so a revoked link stops serving images right away.
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      response.send(Buffer.from(image.bytes));
    } catch (error) {
      console.error("Could not read shared image:", error);
      response.status(500).json({ error: "Could not load the image" });
    }
  });

  return router;
}

export const shareRouter = createShareRouter();
