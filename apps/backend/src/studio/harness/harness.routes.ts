import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import { type AuthRequest } from "../../middleware/auth";
import { findStudioProject } from "../studio.service";
import { requireTrialAccess } from "../../usage/usage.routes";
import {
  enqueueHarness,
  harnessAvailable,
  startHarness,
} from "./harness.service";
import { controlRun, latestRun, publicRun, reviewAngle } from "./harness.store";

const id = z.string().uuid();
const review = z
  .object({
    angleId: z.string().min(1).max(60),
    decision: z.enum(["approved", "rejected"]),
    feedback: z.string().trim().max(1000).default(""),
  })
  .strict();
export function createHarnessRouter(enqueue = enqueueHarness) {
  const harnessRouter = Router();
  harnessRouter.get("/:id/harness", async (request: AuthRequest, response) => {
    if (!id.safeParse(request.params.id).success) {
      response.status(400).json({ error: "Invalid creative ID" });
      return;
    }
    const project = await findStudioProject(
      String(request.params.id),
      request.user!.id,
    );
    if (!project) {
      response.status(404).json({ error: "Creative not found" });
      return;
    }
    response.set("Cache-Control", "no-store").json({
      available: harnessAvailable(),
      campaignGoal: project.campaignGoal,
      campaignContext: project.campaignContext ?? {},
      campaignId: project.campaignId,
      run: publicRun(
        await latestRun(String(request.params.id), request.user!.id),
      ),
    });
  });
  harnessRouter.post(
    "/:id/harness",
    requireTrialAccess,
    async (request: AuthRequest, response) => {
      const parsed = z.object({}).strict().safeParse(request.body);
      if (!id.safeParse(request.params.id).success || !parsed.success) {
        response.status(400).json({
          error: "A valid creative and an empty request body are required.",
        });
        return;
      }
      const projectId = String(request.params.id);
      if (!(await findStudioProject(projectId, request.user!.id))) {
        response.status(404).json({ error: "Creative not found" });
        return;
      }
      if (!harnessAvailable()) {
        response.status(503).json({
          error:
            "Autonomous research is being configured. Please try again shortly.",
        });
        return;
      }
      try {
        const run = await startHarness(projectId, request.user!.id);
        if (!run) {
          response.status(404).json({ error: "Creative not found" });
          return;
        }
        if (run.status === "queued") await enqueue(run);
        response.status(202).json({ run: publicRun(run) });
      } catch (error) {
        response.status(409).json({
          error:
            error instanceof Error
              ? error.message
              : "Research could not start.",
        });
      }
    },
  );
  harnessRouter.post("/:id/harness/:runId/resume", requireTrialAccess);
  harnessRouter.post(
    "/:id/harness/:runId/:action",
    async (request: AuthRequest, response) => {
      const { action } = request.params;
      if (
        !id.safeParse(request.params.id).success ||
        !id.safeParse(request.params.runId).success ||
        !["stop", "resume", "review"].includes(String(action))
      ) {
        response.status(400).json({ error: "Invalid research action" });
        return;
      }
      const projectId = String(request.params.id),
        runId = String(request.params.runId),
        userId = request.user!.id;
      try {
        if (action === "review") {
          const parsed = review.safeParse(request.body);
          if (!parsed.success) {
            response
              .status(400)
              .json({ error: "Choose an angle and a valid decision." });
            return;
          }
          const run = await reviewAngle(
            projectId,
            userId,
            runId,
            parsed.data.angleId,
            parsed.data.decision,
            parsed.data.feedback,
          );
          if (!run) {
            response
              .status(404)
              .json({ error: "Proposal not found or not ready for review" });
            return;
          }
          response.json({ run: publicRun(run) });
          return;
        }
        if (action === "resume" && !harnessAvailable()) {
          response
            .status(503)
            .json({ error: "Research is not configured yet." });
          return;
        }
        const run = await controlRun(
          projectId,
          userId,
          runId,
          action === "stop" ? "stop" : "resume",
        );
        if (!run) {
          response
            .status(404)
            .json({ error: "Run not found or action unavailable" });
          return;
        }
        if (action === "resume") await enqueue(run);
        response.json({ run: publicRun(run) });
      } catch {
        response
          .status(409)
          .json({ error: "Research could not be updated. Reload and retry." });
      }
    },
  );
  const onError: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error(
      "Creative harness request failed",
      error instanceof Error ? error.message : "Unknown error",
    );
    response
      .status(503)
      .json({ error: "Research is unavailable. Please retry shortly." });
  };
  harnessRouter.use(onError);
  return harnessRouter;
}
export const harnessRouter = createHarnessRouter();
