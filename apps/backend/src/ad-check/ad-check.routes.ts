import { eq } from "drizzle-orm";
import { Router, type Response } from "express";
import OpenAI from "openai";
import { z } from "zod";
import { searchCompanyAdsPage } from "../ad-references/ad-references.service";
import { normalizePublicUrl } from "../analysis/url-policy";
import { FirecrawlClient } from "../analysis/firecrawl.client";
import { OpenAIBrandSynthesizer } from "../analysis/openai-brand-synthesizer";
import { db } from "../auth/auth";
import { brand } from "../auth/schema/schema";
import { canAccessBrand } from "../Brand/brands/brand-access";
import { metaPageSearch } from "../competitors/meta-page-search";
import { optionalAuth, verifyAuth, type AuthRequest } from "../middleware/auth";
import { angleNamer } from "./ad-check.angles";
import { createCompetitorFinder } from "./ad-check.discovery";
import { importJobIntoBrand } from "./ad-check.import";
import { createAdCheckJobs, viewJob, type AdCheckJobs } from "./ad-check.jobs";
import { saveAdCheckLead } from "./ad-check.leads";
import { createDailyLimiter } from "./ad-check.limits";
import { createAdReader } from "./ad-check.service";

const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3010",
  "https://narrativee.com",
];
// Each new check pays for a site scan, a discovery agent and several provider reads, so starts are scarce.
const STARTS_PER_IP = 2;
const STARTS_PER_ACCOUNT = 5;
// Whatever the IP says, the ad check never costs more than this many new checks a day.
const STARTS_PER_DAY = 200;
const MODEL_TIMEOUT_MS = 60_000;

const startSchema = z.object({
  url: z.string().trim().min(3).max(2048),
  country: z.string().regex(/^[A-Z]{2}$/),
});
const importSchema = z.object({ brandId: z.uuid() });

const modelName = (): string => process.env.OPENAI_MODEL ?? "gpt-5.6-luna";

function buildJobs(): AdCheckJobs | null {
  const tregToken = process.env.TREG_TOKEN;
  const firecrawlKey = process.env.FIRECRAWL_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!tregToken || !firecrawlKey || !openaiKey) return null;
  // Unmetered on purpose: visitors have no account to bill, and the start limits bound the cost.
  const client = new OpenAI({
    apiKey: openaiKey,
    maxRetries: 1,
    timeout: MODEL_TIMEOUT_MS,
  });
  return createAdCheckJobs({
    find: createCompetitorFinder({
      firecrawl: new FirecrawlClient(firecrawlKey),
      synthesizer: new OpenAIBrandSynthesizer(openaiKey, modelName(), client),
      searchPages: metaPageSearch(),
    }),
    read: createAdReader({
      readAdsPage: (pageId, country, cursor) =>
        searchCompanyAdsPage(pageId, tregToken, { country, cursor }),
      nameAngles: angleNamer(client, modelName()),
    }),
  });
}

let jobs: AdCheckJobs | null | undefined;
const startsByIp = createDailyLimiter(STARTS_PER_IP);
const startsByAccount = createDailyLimiter(STARTS_PER_ACCOUNT);
const startsOverall = createDailyLimiter(STARTS_PER_DAY);
const EVERYONE = "everyone";

function refuseForeignOrigin(
  request: AuthRequest,
  response: Response,
): boolean {
  const origin = request.get("origin");
  if (!origin || ALLOWED_ORIGINS.includes(origin)) return false;
  response.status(403).json({ error: "Origin not allowed" });
  return true;
}

/**
 * Competitor ad check. A visitor gives their site and gets competitors and totals; the
 * ranked ads need an account, and a signed-in account can import them into a brand.
 */
export const adCheckRouter = Router();

adCheckRouter.post(
  "/",
  optionalAuth,
  async (request: AuthRequest, response: Response): Promise<void> => {
    if (refuseForeignOrigin(request, response)) return;
    const parsed = startSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Enter your website and a country." });
      return;
    }
    let url: string;
    try {
      url = normalizePublicUrl(parsed.data.url);
    } catch (cause) {
      response.status(400).json({
        error:
          cause instanceof Error ? cause.message : "Enter a valid website.",
      });
      return;
    }
    jobs ??= buildJobs();
    if (!jobs) {
      response.status(503).json({ error: "The ad check is unavailable." });
      return;
    }
    const ip = request.ip ?? "unknown";
    const account = request.user?.id;
    const hasLeft =
      startsOverall.hasLeft(EVERYONE) &&
      startsByIp.hasLeft(ip) &&
      (!account || startsByAccount.hasLeft(account));
    if (!hasLeft) {
      response.status(429).json({
        error: "You have reached today's limit. Come back tomorrow.",
      });
      return;
    }
    const { job, isNew } = jobs.start(url, parsed.data.country);
    // Reusing a live check costs nothing, so it does not use up a start.
    if (isNew) {
      startsOverall.take(EVERYONE);
      startsByIp.take(ip);
      if (account) startsByAccount.take(account);
    }
    response.status(202).json({ id: job.id });
  },
);

adCheckRouter.get(
  "/:id",
  optionalAuth,
  async (request: AuthRequest, response: Response): Promise<void> => {
    if (refuseForeignOrigin(request, response)) return;
    const job = jobs?.get(request.params.id);
    if (!job) {
      response
        .status(404)
        .json({ error: "This check has expired. Run it again." });
      return;
    }
    const user = request.user;
    const isUnlocked = Boolean(user) && job.step === "done";
    if (user && isUnlocked && !job.leadsSaved.has(user.id)) {
      job.leadsSaved.add(user.id);
      await saveAdCheckLead({
        email: user.email.toLowerCase(),
        url: job.url,
        competitors: job.competitors.map(({ name }) => name),
        country: job.country,
      }).catch((cause: unknown) => {
        job.leadsSaved.delete(user.id);
        console.error("Ad check lead could not be saved", cause);
      });
    }
    response.json(viewJob(job, isUnlocked));
  },
);

adCheckRouter.post(
  "/:id/import",
  verifyAuth,
  async (request: AuthRequest, response: Response): Promise<void> => {
    if (refuseForeignOrigin(request, response)) return;
    const parsed = importSchema.safeParse(request.body);
    const job = jobs?.get(request.params.id);
    if (!parsed.success || !job || job.step !== "done") {
      response
        .status(400)
        .json({ error: "Choose a brand and a finished check." });
      return;
    }
    const [record] = await db
      .select({
        id: brand.id,
        userId: brand.userId,
        guestTokenHash: brand.guestTokenHash,
      })
      .from(brand)
      .where(eq(brand.id, parsed.data.brandId));
    if (!record || !canAccessBrand(record, request)) {
      response.status(404).json({ error: "Brand not found" });
      return;
    }
    try {
      response.json(await importJobIntoBrand(record.id, job));
    } catch (cause) {
      console.error("Ad check import failed", cause);
      response.status(500).json({ error: "The import failed. Please retry." });
    }
  },
);
