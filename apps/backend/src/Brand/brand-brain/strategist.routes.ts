import { Router } from "express";
import { z } from "zod";
import {
  MAX_CHAT_CHARS,
  StrategistUnavailableError,
  chatWithStrategist,
  decideProposal,
  listChat,
  loadStrategistState,
  proposalForCampaign,
  startProposal,
} from "../../strategist";
import { requireTrialAccess } from "../../usage/usage.routes";
import { BrainError, handle, ownedBrand } from "./brain-http";

export const strategistRouter = Router({ mergeParams: true });

const proposalId = (value: unknown): string => z.string().uuid().parse(value);

// The strategist's latest review and the test proposals waiting on the brand.
strategistRouter.get(
  "/",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    response.setHeader("Cache-Control", "no-store");
    response.json(await loadStrategistState(brandId));
  }),
);

// The test a campaign was started from, so its page can say what it tests and why; null for a hand-made campaign.
strategistRouter.get(
  "/campaigns/:campaignId",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const campaignId = z.string().uuid().safeParse(request.params.campaignId);
    if (!campaignId.success) throw new BrainError(400, "Invalid campaign ID");
    response.setHeader("Cache-Control", "no-store");
    response.json({ proposal: await proposalForCampaign(brandId, campaignId.data) });
  }),
);

// Starting a test creates its campaign and creative; the web then sends the brief to start research.
strategistRouter.post(
  "/proposals/:proposalId/start",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const started = await startProposal(brandId, request.user!.id, proposalId(request.params.proposalId));
    if (!started) throw new BrainError(404, "This proposal was already decided");
    response.status(201).json(started);
  }),
);

strategistRouter.post(
  "/proposals/:proposalId/dismiss",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    if (!(await decideProposal(brandId, proposalId(request.params.proposalId), { status: "dismissed" })))
      throw new BrainError(404, "This proposal was already decided");
    response.json({ status: "dismissed" });
  }),
);

const chatMessage = z.object({ text: z.string().trim().min(1).max(MAX_CHAT_CHARS) }).strict();

// The brand's conversation with its strategist, oldest message first.
strategistRouter.get(
  "/chat",
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    response.setHeader("Cache-Control", "no-store");
    response.json({ messages: await listChat(brandId) });
  }),
);

// The team writes to the strategist; it replies and may propose a test, which nothing starts until the team clicks.
strategistRouter.post(
  "/chat",
  requireTrialAccess,
  handle(async (request, response) => {
    const brandId = await ownedBrand(request);
    const parsed = chatMessage.safeParse(request.body);
    if (!parsed.success)
      throw new BrainError(400, `Write a message of at most ${MAX_CHAT_CHARS} characters.`);
    try {
      const messages = await chatWithStrategist(brandId, request.user!.id, parsed.data.text);
      if (!messages) throw new BrainError(404, "Brand not found");
      response.json({ messages });
    } catch (error) {
      if (error instanceof StrategistUnavailableError) throw new BrainError(503, error.message);
      throw error;
    }
  }),
);
