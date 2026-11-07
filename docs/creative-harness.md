---
covers:
  - apps/backend/src/studio/harness
  - apps/backend/src/trigger/creative-harness.ts
---

# Autonomous creative strategy

Campaign folders are created in two steps: name, then one selected business objective (sales, product launch, leads or awareness). The objective is saved on the folder and inherited by every creative file. Optional target markets (one or more countries), start/end dates and offer (regular price or promotion, with an optional discount percentage) are saved as structured campaign context and included in each new run’s immutable objective snapshot. Invalid date ranges and discounts without a promotion are rejected. Existing runs keep their original brief. Existing folders can choose or change their objective on the campaign page. Each creative file can launch a saved research run for its selected Brand Brain product and inherited campaign objective; no free-text campaign brief is required. The run never looks for competitors: it reads the competitors saved in Brand Brain (`brand_competitor`), and launching is refused until at least one has a Meta page ID. Before the first agent turn, the engine reads each saved page's current ads in the campaign country (ScrapeCreators company ads by `pageId`, one paid call per page; a campaign in several markets reads `ALL`), drops videos, and keeps each page's most-seen ads so all of them fit one selection call (60 ads shared between the pages). Competitors without a page ID are listed to the agent but have no ads. If every read fails, or no saved competitor runs image ads in that market, the run stops with that reason and clears the reads so a resume after fixing Brand Brain reads the pages again. **Open Studio** on a campaign creative opens Studio as a panel that slides in from the right and covers the workspace up to the sidebar (Escape closes it). It shows the research view and a prompt. Each message is a direction stored on the latest run (`creative_run.steering`, through `POST /api/studio/projects/:id/harness/message`): a queued or running run reads it before its next lead turn; a stopped or failed run resumes with it; a run with angles reopens with the saved research; the angles already delivered (and their decisions) are kept and listed to both agents, and the new ones are added after them, so asking for more never replaces or repeats what you have; with no run, it launches one. Directions live in the lead agent's system prompt (so condensing never drops them) and in the creative specialist's brief; they never unlock other tools, sources or competitors. A Studio URL for a creative that belongs to a campaign redirects to that creative's campaign page. The lead agent then gives a verdict on every ad (the competitor's saved type, or reject for another product line), submits the competitive analysis, briefs a creative specialist and submits up to 5 angles for human selection (at least 3). Proposals contain the audience, problem, message, hook, visual direction, rationale, hypothesis and observed source URLs. Approved Brand Brain rules remain unchanged.

## From angles to creatives

Once angles exist, the research view lets the user pick up to two reference ads: competitor ads from the run (**Use as reference**), or any ad found through the Meta Ad Library search. Generating a selected angle imports their images into the project and sends them as style references (`styleReferenceIds`) next to the product photos, within the five-reference limit. The brief asks the Studio team to follow each reference's composition, framing, hierarchy, lighting and mood, never its brand, logo, monogram, signature pattern, product, claims or copy. When the user picks nothing, the top-ranked run ad with an image is used, falling back to the next ranked ads if an image no longer downloads. Ad Library image URLs expire, so a picked ad from an old run can fail with a request to pick another ad or re-run the research. The angle card then names the advertisers the creatives are based on.

## Local setup

In development the harness only runs against local Postgres: it refuses a missing or remote `LOCAL_DATABASE_URL`, so a laptop can never write runs into a hosted database. Hosted environments (`NODE_ENV=production` or `RENDER=true`) run it on `DATABASE_URL`, the same rule the shared pool in `auth/auth.ts` uses; see [Production](#production). The configured Trigger project is [Narrativee](https://cloud.trigger.dev/orgs/we-do-bd96/projects/narrativee-_6Zl/env/dev/runs), reference `proj_uclnpbyzigdcivkwdzfc`, matching the supplied development API key. The CLI account must also have access to this project to run its development worker.

All development database work uses `LOCAL_DATABASE_URL`. Keep it pointed at Docker Postgres, e.g. `postgresql://postgres:password@127.0.0.1:5432/postgres`. Check the selected host before applying migrations. Migration `0030_creative_harness.sql` is registered in `db:migrate-brands`.

Configure these server-only values in `apps/backend/.env`:

```dotenv
LOCAL_DATABASE_URL=postgresql://postgres:password@127.0.0.1:5432/postgres
TREG_TOKEN=<an org-scoped research agent token>
TRIGGER_PROJECT_REF=<Narrativee project ref>
TRIGGER_SECRET_KEY=<Trigger Development environment key>
```

`OPENAI_API_KEY` and the application's existing model pricing/credit configuration are also required. Never expose these keys through `NEXT_PUBLIC_` variables. The plugin credentials used by a coding assistant are not automatically available to the application.

Run the API with `pnpm --filter backend dev`. From `apps/backend`, start the separate local worker:

```sh
pnpm dlx trigger.dev@4.7.5 dev --config trigger.config.ts --env-file .env
```

The local worker must remain running for background work. Closing a browser tab does not stop it. Nothing here deploys a worker or syncs local environment variables to a hosted environment. Only the saved run UUID is passed to Trigger; the local worker loads product and research context from the local database.

## Production

The Launch research button is enabled only when the API reports the harness available: `TREG_TOKEN`, `TRIGGER_SECRET_KEY`, `TRIGGER_PROJECT_REF` and `OPENAI_API_KEY` are set and `DATABASE_URL` is present. A missing value keeps the button disabled with "Autonomous research is being set up."

- **API (Render).** Set the four values above. `TRIGGER_SECRET_KEY` must be the Trigger **Production** key; a development key queues runs for a local `trigger.dev dev` worker that is not running.
- **Worker (Trigger.dev Production).** Deploy from `apps/backend` with `pnpm dlx trigger.dev@4.7.5 deploy --config trigger.config.ts`. The worker loads everything from the database, so its environment needs `NODE_ENV=production`, `DATABASE_URL`, `TREG_TOKEN`, `OPENAI_API_KEY` and `META_ACCESS_TOKEN` (native Ad Library search; without it the agent falls back to paid treg providers). The hosted `DATABASE_URL` uses `sslmode=verify-full` with a CA file path; that file must exist in the worker image, or the URL must point to a path the worker can read.
- **Connections.** Supabase session mode allows 15 clients. Each worker process opens up to 5, alongside the API, so keep worker concurrency low or move the worker to the transaction pooler.
- **Database.** Migrations `0030_creative_harness.sql` and later must be applied (`pnpm --filter backend db:migrate-brands` against production).

## Execution and recovery

- `creative_run` stores the product/brand snapshot, objective, checkpoint, sources, tool receipts, proposals and decisions. The public API does not return model conversation state or worker credentials.
- One active run is allowed per creative file. Ownership is checked before reading or changing a run. RLS is enabled and browser database roles have no direct access.
- The worker holds a renewable, fenced lease. Old workers cannot overwrite checkpoints after stop, recovery or another worker claim.
- Model output and pending tool-call IDs are saved before tool execution. Tool results are saved before continuing. treg calls use stable idempotency keys and backend-owned customer/workspace/run attribution.
- A $0.25 per-run research budget and $0.10 per-call ceiling are enforced separately from AI credits. Actual treg charges are recorded in the existing credit ledger; idempotent replays retain the original cost for the run's budget. Unknown outcomes keep their budget reservation. No new customer invoicing system is introduced.
- Catalogue tools must have a `data` or research `routed` kind, GET/POST method and an approved research capability (`web.search`, `web.answer`, `web.extract`, `web.extract.batch`, `meta-ads.library.search`). Raw upstream URLs, publishing tools and account-management tools are not exposed.
- Discovery returns only supported synchronous research endpoints with compact metadata. Query arrays use JSON encoding and scalar numbers are serialized as URL query strings. Large completed histories restart the model conversation from saved evidence and receipts; original receipts, citations, budgets and pending tool batches remain intact.
- There is no fixed lead-agent turn limit. Each launch or explicit resume gets a 25-minute execution window, checked between model/tool calls before Trigger’s 30-minute hard timeout; automatic worker retries retain that deadline. Three consecutive rounds without a new successful tool result prompt a change of approach; five pause execution with saved evidence. A Treg HTTP 401 (rejected server `TREG_TOKEN`) stops the run immediately with a credential message. When the stall happens with no competitor ad selected, the run says none of the saved competitors' ads sells this product type. A selection that rejects newly found ads counts as progress. Repeated outputs (ignoring receipt billing IDs, costs and request metadata), failed steps and responses without tool calls do not count as progress. Resume resets the deadline and stall counter while retaining receipts, evidence and the remaining research budget; only research saved by an earlier execution is condensed on resume. AI calls continue to use the existing credit ledger. The lead agent has five tools: `select_competitor_ads`, `search_web` (at most 3, for product facts or a competitor's offer, never to find competitors), `submit_competitive_analysis`, `consult_creative` and `submit_angles`. While saved ads await a verdict, only the selection tool is offered. The comparison records competitor positioning, repeated creative patterns, opportunities, verified performance evidence when a source explicitly publishes it, and evidence limitations. Performance values require an exact excerpt present in the collected research and a source URL. A deterministic coverage score reports research completeness across advertiser diversity, sample size, visual evidence, market scope, sourced performance metrics and source depth; it does not rate ad outcomes. The lead agent pins down the product type and rejects ads that share only an ingredient or keyword with the product inside a different product type. Ad selection validates each verdict on its own: an unknown ID, own-brand ad, video or non-verbatim excerpt is returned as skipped with its reason while the valid ads are kept. Selected ads in EU markets get Meta's published reach from one Ad Library detail read each; an ad its details reveal as a video is removed. Ads are ranked by EU reach, then days running × live variants. The creative specialist receives the images of the ten best-ranked selected ads (low detail) next to their copy; if an image URL can no longer be downloaded, the consultation is retried once with the copy only. The worker also reloads the brand's 12 newest social-spying finds as `context.socialInsights` (decoded TikTok hooks, comment objections and verbatim buyer phrases; see [Brand Brain](brand-brain.md)). Only the creative specialist reads them: the lead agent's context snapshot leaves them out to stay under its input cap. The specialist borrows hook structures, answers common objections and writes in buyers' words, naming a post URL in the rationale text only, since TikTok posts are not citable sources. At least one proposed angle must cite an observed competitor ad. The submission tool constrains citations to observed source URLs, which are also checked on receipt. Ad activity is never treated as proof of conversions.
- Competitor ad analytics (`competitor-ad-analytics.ts`, copy rules in `ad-copy-signals.ts`) are rebuilt and saved in the checkpoint as `adAnalytics` whenever the selection is re-ranked (each selection change and each resume) and when the competitive analysis is accepted. They count, over the selected competitor ads, recurring keywords and two-word phrases in the ad's own language (function words and advertiser names excluded), the opening line of each top-ranked creative, the format mix (image, video, carousel, other), offer mechanics and CTAs matched by EN/FR/ES/DE/IT phrase lists, and one profile per advertiser. Each signal carries the ads behind it with their best and average `adRanking` rank, summed Meta EU reach, longest run and most live variants; `topSignals` lists signals shared by at least two ads, best average rank first. The only judgment step is themes: they are the lead agent's `creativePatterns`, already validated against selected ad IDs by `submit_competitive_analysis`, so no extra model call or citation path exists. The lead agent receives the analytics in the `select_competitor_ads` result and the creative specialist in its brief context. `publicRun` returns them and the research view shows them as bar charts (keywords, phrases, formats, offers, CTAs, themes), top signals, hooks and advertiser profiles, labelled as counts tied to reach, run time and variants, never conversions or spend. `source: "competitors"` leaves room for the brand's own past Meta ads to be analysed into the same shape and compared later; that comparison is not built yet.
- Stop is cooperative: an already-started provider call may finish, but no subsequent work can be committed by that worker. Resume continues the saved checkpoint. Unknown tool calls older than 23 hours are not automatically replayed because treg's idempotency retention is limited.
- A crash between a completed model response and its database checkpoint can require a fresh model call. Provider execution is not advertised as exactly-once.
- Trigger.dev run traces record each lead/specialist model turn and tool call, including timestamps, duration, tool/provider identifiers, result counts and sanitized errors. Harness tool arguments are hashed in structured logs; activity messages omit generated search text. Harness instrumentation does not log prompts, model reasoning or credentials. The Narrativee activity feed remains the user-facing summary.
- Select/reject decisions and feedback survive refreshes and enter the next completed run's research context. The public Meta library does not provide commercial conversion or ROAS metrics; account-level performance ingestion and automated learning from the user's own results remain separate milestones. Public platform benchmarks are included only when research returns an explicit, source-backed measurement.

## Verification

```sh
cd apps/backend
node --import tsx --test tests/harness-engine.test.ts tests/harness-research-gates.test.ts tests/competitor-ad-analytics.test.ts
node --import tsx scripts/run-billing-tests.ts harness
```

The integration runner refuses remote database hosts and creates a disposable `harness_flow_test_*` database. Providers and job dispatch are mocked: no paid research, real model calls or production writes are made by these checks.

References: [Trigger setup](https://trigger.dev/docs/manual-setup), [treg product integration](https://treg.to/integrate.md), [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling).

## Reference

<!-- docs-sync:start -->
<!-- Generated by scripts/docs-sync.mjs from `covers`. Do not edit by hand. -->

### HTTP routes

| Method | Path (relative to mount) | Source |
| --- | --- | --- |
| GET | `/:id/harness` | [apps/backend/src/studio/harness/harness.routes.ts](../apps/backend/src/studio/harness/harness.routes.ts) |
| POST | `/:id/harness/:runId/:action` | [apps/backend/src/studio/harness/harness.routes.ts](../apps/backend/src/studio/harness/harness.routes.ts) |
| POST | `/:id/harness/:runId/resume` | [apps/backend/src/studio/harness/harness.routes.ts](../apps/backend/src/studio/harness/harness.routes.ts) |
| POST | `/:id/harness/message` | [apps/backend/src/studio/harness/harness.routes.ts](../apps/backend/src/studio/harness/harness.routes.ts) |
| POST | `/:id/harness` | [apps/backend/src/studio/harness/harness.routes.ts](../apps/backend/src/studio/harness/harness.routes.ts) |

### Background jobs

| Task id | Schedule | Source |
| --- | --- | --- |
| `creative-harness` | on demand | [apps/backend/src/trigger/creative-harness.ts](../apps/backend/src/trigger/creative-harness.ts) |

### Environment variables

| Variable | Read in |
| --- | --- |
| `OPENAI_API_KEY` | [apps/backend/src/studio/harness/harness.service.ts](../apps/backend/src/studio/harness/harness.service.ts) |
| `TREG_TOKEN` | [apps/backend/src/studio/harness/harness.service.ts](../apps/backend/src/studio/harness/harness.service.ts)<br>[apps/backend/src/studio/harness/treg.client.ts](../apps/backend/src/studio/harness/treg.client.ts) |
| `TRIGGER_PROJECT_REF` | [apps/backend/src/studio/harness/harness.service.ts](../apps/backend/src/studio/harness/harness.service.ts) |
| `TRIGGER_SECRET_KEY` | [apps/backend/src/studio/harness/harness.service.ts](../apps/backend/src/studio/harness/harness.service.ts) |
<!-- docs-sync:end -->
