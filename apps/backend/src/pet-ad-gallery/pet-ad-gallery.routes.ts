import { Router } from "express";
import { searchCompanyAds } from "../ad-references/ad-references.service";
import { createPetAdGallery } from "./pet-ad-gallery.service";

const BROWSER_CACHE_SECONDS = 3600;

const readGallery = createPetAdGallery((pageId) =>
  searchCompanyAds(pageId, process.env.SCRAPECREATORS_API_KEY ?? ""),
);

/** Public, unauthenticated read of the live ads shown on the marketing site's pet ad pages. */
export const petAdGalleryRouter = Router();
petAdGalleryRouter.get("/:slug", async (request, response) => {
  if (!process.env.SCRAPECREATORS_API_KEY) {
    response.status(503).json({ error: "The ad gallery is unavailable." });
    return;
  }
  try {
    const ads = await readGallery(request.params.slug);
    if (!ads) {
      response.status(404).json({ error: "Brand not found" });
      return;
    }
    response.setHeader(
      "Cache-Control",
      `public, max-age=${BROWSER_CACHE_SECONDS}`,
    );
    response.json({ ads });
  } catch (cause) {
    console.error("Pet ad gallery load failed", cause);
    response.status(502).json({ error: "The ads could not be loaded." });
  }
});
