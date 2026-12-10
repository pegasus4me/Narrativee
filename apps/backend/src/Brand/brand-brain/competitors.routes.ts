import { Router } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../auth/auth";
import { brandCompetitor } from "../../auth/schema/schema";
import {
  competitorInputSchema,
  listCompetitorAds,
  listSocialFinds,
} from "../../competitors";
import { BrainError, handle, ownedBrand } from "./brain-http";

export const competitorsRouter = Router({ mergeParams: true });

const activeCompetitor = (id: string, brandId: string) =>
  and(
    eq(brandCompetitor.id, id),
    eq(brandCompetitor.brandId, brandId),
    isNull(brandCompetitor.archivedAt),
  );

// What the competitor-spying task found, newest first.
competitorsRouter.get(
  "/ads",
  handle(async (request, response) => {
    response.json(await listCompetitorAds(await ownedBrand(request)));
  }),
);

// Viral TikToks the social-spying task decoded: hook, comment objections and buyer words.
competitorsRouter.get(
  "/social",
  handle(async (request, response) => {
    response.json(await listSocialFinds(await ownedBrand(request)));
  }),
);

competitorsRouter.post(
  "/",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const [competitor] = await db
      .insert(brandCompetitor)
      .values({
        ...competitorInputSchema.parse(request.body),
        brandId,
        source: "user",
      })
      .returning();
    response.status(201).json(competitor);
  }),
);

competitorsRouter.patch(
  "/:id",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const [competitor] = await db
      .update(brandCompetitor)
      .set({
        ...competitorInputSchema.parse(request.body),
        updatedAt: new Date(),
      })
      .where(
        activeCompetitor(z.string().uuid().parse(request.params.id), brandId),
      )
      .returning();
    if (!competitor) throw new BrainError(404, "Competitor not found");
    response.json(competitor);
  }),
);

competitorsRouter.delete(
  "/:id",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const [competitor] = await db
      .update(brandCompetitor)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        activeCompetitor(z.string().uuid().parse(request.params.id), brandId),
      )
      .returning({ id: brandCompetitor.id });
    if (!competitor) throw new BrainError(404, "Competitor not found");
    response.status(204).end();
  }),
);
