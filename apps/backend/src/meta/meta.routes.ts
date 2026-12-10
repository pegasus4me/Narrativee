import { randomBytes } from "node:crypto";
import { Router, type Response } from "express";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import { db } from "../auth/auth";
import { brand, metaConnection, metaOauthState } from "../auth/schema/schema";
import { optionalAuth, verifyAuth, type AuthRequest } from "../middleware/auth";
import { BrainError, ownedBrand } from "../Brand/brand-brain/brain-http";
import {
  encryptMetaToken,
  exchangeMetaCode,
  MetaError,
  metaAdAccount,
  metaAdAccounts,
  metaConfig,
  metaFrontendOrigin,
  metaLoginUrl,
  stateHash,
} from "./meta-oauth";
import {
  connectedMeta,
  forgetCreativePerformance,
  linkCreativeManually,
  listAccountAds,
  readPerformanceReport,
  type ReportScope,
  syncCreativePerformance,
  unlinkCreative,
} from "./creative-performance.service";

const cookieName = "narrativee_meta_state";
// Which workspace page the callback lands on; anything else falls back to Integrations.
const returnCookieName = "narrativee_meta_return";
const returnPaths = {
  integrations: "/workspace/integrations",
  onboarding: "/workspace/onboarding",
} as const;
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/meta/callback",
});

function handle(
  action: (
    request: AuthRequest,
    response: Response,
    brandId: string,
  ) => Promise<void>,
) {
  return async (request: AuthRequest, response: Response) => {
    response.set("Cache-Control", "no-store");
    try {
      const brandId = await ownedBrand(request);
      if (
        request.method !== "GET" &&
        request.headers.origin !== metaFrontendOrigin()
      )
        throw new MetaError(
          403,
          "Open this action from your Narrativee workspace.",
        );
      await action(request, response, brandId);
    } catch (error) {
      const cause =
        error instanceof Error && "cause" in error && error.cause
          ? error.cause
          : error;
      const schemaMissing =
        typeof cause === "object" &&
        cause !== null &&
        "code" in cause &&
        (cause.code === "42P01" || cause.code === "42703");
      const status = schemaMissing
        ? 503
        : error instanceof MetaError || error instanceof BrainError
          ? error.status
          : error instanceof z.ZodError
            ? 400
            : 500;
      response.status(status).json({
        error: schemaMissing
          ? "Meta connection setup is incomplete. Ask your workspace administrator to apply the database migrations and restart the API."
          : error instanceof MetaError || error instanceof BrainError
            ? error.message
            : "Meta connection could not be updated. Please retry.",
      });
    }
  };
}

export const metaRouter = Router();

metaRouter.get(
  "/callback",
  optionalAuth,
  async (request: AuthRequest, response) => {
    response.set({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    const state = z
      .string()
      .regex(/^[a-f\d]{64}$/)
      .safeParse(request.query.state);
    const cookie: unknown = request.cookies?.[cookieName];
    const returnTo: unknown = request.cookies?.[returnCookieName];
    response.clearCookie(cookieName, cookieOptions());
    response.clearCookie(returnCookieName, cookieOptions());
    if (!state.success || cookie !== state.data || !request.user) {
      response
        .status(400)
        .send("Meta connection expired. Return to Integrations and try again.");
      return;
    }
    let destination: URL | undefined;
    try {
      const [pending] = await db
        .update(metaOauthState)
        .set({ consumedAt: new Date() })
        .where(
          and(
            eq(metaOauthState.stateHash, stateHash(state.data)),
            eq(metaOauthState.userId, request.user.id),
            gt(metaOauthState.expiresAt, new Date()),
            isNull(metaOauthState.consumedAt),
          ),
        )
        .returning();
      if (!pending)
        throw new MetaError(
          400,
          "Meta connection expired. Return to Integrations and try again.",
        );
      destination = new URL(
        returnTo === "onboarding"
          ? returnPaths.onboarding
          : returnPaths.integrations,
        metaConfig().frontendOrigin,
      );
      destination.searchParams.set("brandId", pending.brandId);
      if (request.query.error) {
        await db
          .delete(metaOauthState)
          .where(eq(metaOauthState.stateHash, pending.stateHash));
        destination.searchParams.set("meta", "cancelled");
        response.redirect(303, destination.href);
        return;
      }
      const code = z.string().min(1).max(4096).parse(request.query.code);
      const result = await exchangeMetaCode(code);
      await db.transaction(async (transaction) => {
        const [owner] = await transaction
          .select({ id: brand.id })
          .from(brand)
          .where(
            and(
              eq(brand.id, pending.brandId),
              eq(brand.userId, request.user!.id),
            ),
          )
          .for("update");
        if (!owner) throw new MetaError(404, "Brand not found");
        const [active] = await transaction
          .delete(metaOauthState)
          .where(
            and(
              eq(metaOauthState.stateHash, pending.stateHash),
              gt(metaOauthState.expiresAt, new Date()),
            ),
          )
          .returning();
        if (!active)
          throw new MetaError(
            409,
            "Meta connection was cancelled. Try connecting again.",
          );
        const values = {
          brandId: pending.brandId,
          metaUserId: result.profile.id,
          metaUserName: result.profile.name,
          encryptedAccessToken: encryptMetaToken(result.token, pending.brandId),
          expiresAt: result.expiresAt,
          adAccountId: null,
          adAccountName: null,
          updatedAt: new Date(),
        };
        await transaction
          .insert(metaConnection)
          .values(values)
          .onConflictDoUpdate({ target: metaConnection.brandId, set: values });
      });
      destination.searchParams.set("meta", "connected");
      response.redirect(303, destination.href);
    } catch {
      if (destination) {
        destination.searchParams.set("meta", "failed");
        response.redirect(303, destination.href);
      } else
        response
          .status(400)
          .send(
            "Meta connection expired. Return to Integrations and try again.",
          );
    }
  },
);

metaRouter.use(verifyAuth);

metaRouter.get(
  "/brands/:brandId",
  handle(async (_request, response, brandId) => {
    let configured = true;
    try {
      metaConfig();
    } catch {
      configured = false;
    }
    const [connection] = await db
      .select({
        name: metaConnection.metaUserName,
        expiresAt: metaConnection.expiresAt,
        adAccountId: metaConnection.adAccountId,
        adAccountName: metaConnection.adAccountName,
      })
      .from(metaConnection)
      .where(eq(metaConnection.brandId, brandId));
    response.json({
      configured,
      connection: connection
        ? {
            ...connection,
            expired: connection.expiresAt <= new Date(),
          }
        : null,
    });
  }),
);

metaRouter.post(
  "/brands/:brandId/connect",
  handle(async (request, response, brandId) => {
    const returnTo = z
      .object({ returnTo: z.enum(["integrations", "onboarding"]).optional() })
      .optional()
      .parse(request.body)?.returnTo;
    const state = randomBytes(32).toString("hex");
    const url = metaLoginUrl(state);
    await db
      .delete(metaOauthState)
      .where(lt(metaOauthState.expiresAt, new Date()));
    await db
      .delete(metaOauthState)
      .where(
        and(
          eq(metaOauthState.brandId, brandId),
          eq(metaOauthState.userId, request.user!.id),
        ),
      );
    await db.insert(metaOauthState).values({
      stateHash: stateHash(state),
      brandId,
      userId: request.user!.id,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    });
    response.cookie(cookieName, state, {
      ...cookieOptions(),
      maxAge: 10 * 60_000,
    });
    response.cookie(returnCookieName, returnTo ?? "integrations", {
      ...cookieOptions(),
      maxAge: 10 * 60_000,
    });
    response.json({ url });
  }),
);

metaRouter.get(
  "/brands/:brandId/ad-accounts",
  handle(async (request, response, brandId) => {
    const cursor = z
      .string()
      .min(1)
      .max(4096)
      .optional()
      .parse(request.query.cursor);
    const { token } = await connectedMeta(brandId);
    response.json(await metaAdAccounts(token, cursor));
  }),
);

metaRouter.put(
  "/brands/:brandId/ad-account",
  handle(async (request, response, brandId) => {
    const { accountId } = z
      .object({ accountId: z.string().regex(/^act_\d+$/) })
      .parse(request.body);
    const { connection, token } = await connectedMeta(brandId);
    const account = await metaAdAccount(token, accountId);
    const updated = await db
      .update(metaConnection)
      .set({ adAccountId: account.id, adAccountName: account.name })
      .where(
        and(
          eq(metaConnection.brandId, brandId),
          eq(
            metaConnection.encryptedAccessToken,
            connection.encryptedAccessToken,
          ),
        ),
      )
      .returning({ brandId: metaConnection.brandId });
    if (!updated.length)
      throw new MetaError(
        409,
        "Your Meta connection changed. Reload and try again.",
      );
    response.json({ account });
  }),
);

metaRouter.delete(
  "/brands/:brandId",
  handle(async (_request, response, brandId) => {
    await db.transaction(async (transaction) => {
      // Serialize with callback persistence so disconnect cannot restore an in-flight token.
      await transaction
        .select({ id: brand.id })
        .from(brand)
        .where(eq(brand.id, brandId))
        .for("update");
      await transaction
        .delete(metaConnection)
        .where(eq(metaConnection.brandId, brandId));
      await transaction
        .delete(metaOauthState)
        .where(eq(metaOauthState.brandId, brandId));
      await forgetCreativePerformance(transaction, brandId);
    });
    response.json({ disconnected: true });
  }),
);

const creativeLinkSchema = z.object({
  assetId: z.string().uuid(),
  adId: z.string().regex(/^\d+$/),
});

metaRouter.get(
  "/brands/:brandId/ads",
  handle(async (_request, response, brandId) => {
    response.json({ ads: await listAccountAds(brandId) });
  }),
);

metaRouter.put(
  "/brands/:brandId/creative-links",
  handle(async (request, response, brandId) => {
    const { assetId, adId } = creativeLinkSchema.parse(request.body);
    await linkCreativeManually(brandId, assetId, adId);
    response.json({ linked: true });
  }),
);

metaRouter.delete(
  "/brands/:brandId/creative-links",
  handle(async (request, response, brandId) => {
    const { assetId, adId } = creativeLinkSchema.parse(request.body);
    await unlinkCreative(brandId, assetId, adId);
    response.json({ unlinked: true });
  }),
);

const reportQuerySchema = z
  .object({
    days: z.coerce.number().int().min(1).max(90).default(30),
    projectId: z.string().uuid().optional(),
    campaignId: z.string().uuid().optional(),
  })
  // Neither id means the whole brand.
  .refine((query) => !(query.projectId && query.campaignId), {
    message: "Pass at most one of projectId or campaignId",
  });

metaRouter.get(
  "/brands/:brandId/creative-performance",
  handle(async (request, response, brandId) => {
    const query = reportQuerySchema.parse(request.query);
    const scope: ReportScope = query.projectId
      ? { kind: "project", id: query.projectId }
      : query.campaignId
        ? { kind: "campaign", id: query.campaignId }
        : { kind: "brand" };
    response.json({
      days: query.days,
      ...(await readPerformanceReport(brandId, scope, query.days)),
    });
  }),
);

metaRouter.post(
  "/brands/:brandId/creative-performance/sync",
  handle(async (_request, response, brandId) => {
    response.json(await syncCreativePerformance(brandId));
  }),
);
