import { Router } from "express";
import { loadResearchTimeline, nextChecks } from "../brand-listening";
import { handle, ownedBrand } from "./brain-http";

export const listeningRouter = Router({ mergeParams: true });

// The research timeline: what monitoring found about the brand's customers, competitors and category searches, newest first.
listeningRouter.get(
  "/",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    response.json({
      events: await loadResearchTimeline(brandId),
      nextChecks: nextChecks(),
    });
  }),
);
