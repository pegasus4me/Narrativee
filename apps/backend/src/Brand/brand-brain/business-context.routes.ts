import { Router } from "express";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../../auth/auth";
import { brandBrainItem } from "../../auth/schema/schema";
import { handle, ownedBrand } from "./brain-http";
import {
  businessContextKeys,
  businessContextSchema,
} from "./business-context.schema";
import { suggestAudienceSegments } from "./audience-suggestions";
import { requireTrialAccess } from "../../usage/usage.routes";

export const businessContextRouter = Router({ mergeParams: true });

businessContextRouter.get(
  "/",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const items = await db
      .select()
      .from(brandBrainItem)
      .where(
        and(
          eq(brandBrainItem.brandId, brandId),
          inArray(brandBrainItem.sourceKey, Object.values(businessContextKeys)),
          isNull(brandBrainItem.archivedAt),
        ),
      );
    response.setHeader("Cache-Control", "no-store");
    response.json({
      ageRange:
        items.find((item) => item.sourceKey === businessContextKeys.ageRange)
          ?.content ?? "All ages",
      customerCategory:
        items.find(
          (item) => item.sourceKey === businessContextKeys.customerCategory,
        )?.content ?? "",
      customerProfile:
        items.find(
          (item) => item.sourceKey === businessContextKeys.customerProfile,
        )?.content ?? "",
      expectations:
        items.find(
          (item) => item.sourceKey === businessContextKeys.expectations,
        )?.content ?? "",
    });
  }),
);

businessContextRouter.put(
  "/",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const input = businessContextSchema.parse(request.body);
    await db
      .insert(brandBrainItem)
      .values(
        (
          Object.keys(businessContextKeys) as Array<
            keyof typeof businessContextKeys
          >
        )
          .filter((key) => input[key] !== undefined)
          .map((key) => ({
            brandId,
            kind: "rule",
            category: "other",
            source: "user",
            sourceKey: businessContextKeys[key],
            content: input[key]!,
            createdBy: request.user!.id,
          })),
      )
      .onConflictDoUpdate({
        target: [brandBrainItem.brandId, brandBrainItem.sourceKey],
        set: {
          content: sql`excluded.content`,
          source: "user",
          createdBy: request.user!.id,
          archivedAt: null,
        },
      });
    response.setHeader("Cache-Control", "no-store");
    response.json(input);
  }),
);

businessContextRouter.post(
  "/audience-suggestions",
  requireTrialAccess,
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    response.setHeader("Cache-Control", "no-store");
    response.json({
      segments: await suggestAudienceSegments(request.user!.id, brandId),
    });
  }),
);
