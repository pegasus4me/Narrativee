---
covers:
  - apps/backend/src/brands
  - apps/backend/src/analysis
  - apps/backend/src/brand-brain
  - apps/backend/src/onboarding
  - apps/backend/src/brand-board
  - apps/backend/src/competitors
---

# Brands, site analysis and Brand Brain

A **brand** belongs to a user, or to a guest identified by a hashed cookie token. Everything else in the workspace is scoped to one brand.

## Flow

1. **Site analysis** (`analysis/`). A public URL is normalized and checked against the URL policy. context.dev scrapes it (page, screenshot, links, and brand colors, fonts and logo through its Brand and Styleguide endpoints) when `CONTEXT_DEV_API_KEY` is set, with Firecrawl as the fallback, and an OpenAI synthesizer produces the brand diagnosis. The scan then runs the competitor discovery agent (`competitors/`). Scans run in the background; `recoverInterruptedScans` restarts them after a crash or deploy. The homepage scrape and the discovery searches of the first onboarding scan are not charged to the customer.
2. **Brand Brain import** (`brand-brain/website-sync.ts`). The completed analysis is turned into brain items (text, colors, fonts) and assets (images uploaded to storage). Concurrent syncs for the same brand share one promise. A failing image never drops the usable text. Archived findings are included in the import, so a finding the user removed stays removed.
3. **Competitors** (`competitors/`, table `brand_competitor`). At the end of the scan, an agent names up to 10 competitors from its knowledge of the category (`search_web` only to settle doubts) and picks each one's Facebook page with `search_meta_pages`, a free Meta Ad Library search in every country grouped by page. It saves name, domain, Meta `page_id` and type (direct or substitute); a page ID must come from a search result, and an uncertain page stays empty rather than wrong. The TikTok handle is left for the user. Competitors the brand already has (same name, domain or page, archived ones included) are skipped, so a removed competitor is not brought back. Onboarding shows the list for removal; Brand Brain (Competitors) adds, edits and removes them. The scan used to store competitor *websites* in `site_analysis.competitor_candidates`; that field is now always empty.
4. **Competitor spying** (`competitors/competitor-spying.ts`, `trigger/competitor-spying.ts`, table `competitor_ad`). The "spying" pill in the workspace header sets `brand.competitor_spying` (`PATCH /api/brands/:id`, owner only; guests do not see the pill). Twice a day (06:00 and 18:00 UTC) the `competitor-spying` Trigger task reads, for each brand with spying on, the active Meta ads of every competitor that has a Meta page ID through ScrapeCreators (`searchCompanyAds` with `SCRAPECREATORS_API_KEY`, one paid request per competitor, all countries, first page of about 30 ads). Meta's own Ad Library API is not used because it only lists ads shown in the EU or UK, so US competitors always came back empty. Catalog ads whose body is a `{{product.brand}}` placeholder take their copy from the first card. Ads are stored once per competitor and Meta ad ID, so `first_seen_at` is the day the agent first saw the launch; a failing page is counted and skipped. `GET /api/brands/:brandId/brain/competitors/ads` lists the 100 newest finds with the competitor name. Without `SCRAPECREATORS_API_KEY` the task skips. There is no Spy page any more: the finds are stored and served by the endpoint above, but no workspace page lists them.
5. **Social spying** (`competitors/social-spying.ts`, `competitors/treg-social.ts`, `competitors/social-insight.ts`, `trigger/social-spying.ts`, table `social_find`). Once a day (07:00 UTC) the `social-spying` Trigger task runs for each owned brand with spying on. It reads, through treg with the server's `TREG_TOKEN`, the most popular TikToks of every competitor that has a `tiktokHandle` (the two most-viewed per competitor) and the three most-viewed TikToks of the past week for a category search the model derives from the brand's products (for example "fresh dog food"). Posts already stored for the brand are skipped before anything else is paid for. At most six new posts per run then get their transcript and first comment page (about 20 comments), and one model call decodes each: the hook of the first seconds (quoted when spoken), hook type, tension, payoff, the objections viewers raise, what makes them want it, and buyer phrases. Buyer phrases not found verbatim in a comment are dropped. treg calls are pinned to ScrapeCreators endpoints (`scrapecreators.x.v3-tiktok-profile-videos`, `scrapecreators.tiktok.search.videos`, `scrapecreators.x.v1-tiktok-video-transcript`, `scrapecreators.tiktok.video.comments`), so every response has one shape. Each is one credit ($0.00188), so a brand costs at most (competitors with a TikTok handle + 13) calls a day, under $0.05 with ten handles, and much less once its competitors' top posts are stored. The model calls are billed to the brand owner's credits as one `social_spying` operation per brand per day; an account without access is skipped. `GET /api/brands/:brandId/brain/competitors/social` lists the 100 newest finds. Research runs read the 12 newest as `socialInsights` (see [creative harness](creative-harness.md)). Instagram is not read yet because competitors have no saved Instagram handle. Without `TREG_TOKEN` or `OPENAI_API_KEY` the task skips.
6. **Products and business context.** These are extracted from the website and edited by the user. Extraction only runs when the user asks for it, so a removed product found again on the website is restored, with the photos removed alongside it; photos removed on their own stay removed, and existing products keep the user's edits. Each product's description comes from its own product page, because homepage cards often show only a badge or tagline; a saved description that still equals the card text counts as unedited and is replaced by the page description on the next extraction. Studio and the harness read them through `loadCampaignContext` / `BrandBrainContext`. On the onboarding audience step, once the scan has finished, `suggestAudienceSegments` turns the latest diagnosis into up to three short customer groups (one metered call). The user taps a group to add it, and nothing is saved until they do.
7. **Brand board** (`brand-board/`) is a CLI-only experiment. See its [README](../apps/backend/src/brand-board/README.md).

## Reference

<!-- docs-sync:start -->
<!-- Generated by scripts/docs-sync.mjs from `covers`. Do not edit by hand. -->

### Mounted routers

| Prefix | Router | Source |
| --- | --- | --- |
| /:brandId/brain/business-context | `businessContextRouter` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| /:brandId/brain/competitors | `competitorsRouter` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| /:brandId/brain/products | `productsRouter` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |

### HTTP routes

| Method | Path (relative to mount) | Source |
| --- | --- | --- |
| DELETE | `/:brandId/brain/assets/:id` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| DELETE | `/:brandId/brain/items/:id` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| DELETE | `/:id` | [apps/backend/src/brand-brain/competitors.routes.ts](../apps/backend/src/brand-brain/competitors.routes.ts) |
| DELETE | `/:id` | [apps/backend/src/brand-brain/products.routes.ts](../apps/backend/src/brand-brain/products.routes.ts) |
| DELETE | `/:id` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| GET | `/:brandId/brain/assets/:id` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| GET | `/:brandId/brain` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| GET | `/:id/messages` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| GET | `/:id` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| GET | `/:id` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| GET | `/` | [apps/backend/src/brand-brain/business-context.routes.ts](../apps/backend/src/brand-brain/business-context.routes.ts) |
| GET | `/` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| GET | `/ads` | [apps/backend/src/brand-brain/competitors.routes.ts](../apps/backend/src/brand-brain/competitors.routes.ts) |
| GET | `/profile` | [apps/backend/src/onboarding/onboarding.routes.ts](../apps/backend/src/onboarding/onboarding.routes.ts) |
| GET | `/social` | [apps/backend/src/brand-brain/competitors.routes.ts](../apps/backend/src/brand-brain/competitors.routes.ts) |
| PATCH | `/:brandId/brain/items/:id` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| PATCH | `/:id` | [apps/backend/src/brand-brain/competitors.routes.ts](../apps/backend/src/brand-brain/competitors.routes.ts) |
| PATCH | `/:id` | [apps/backend/src/brand-brain/products.routes.ts](../apps/backend/src/brand-brain/products.routes.ts) |
| PATCH | `/:id` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| POST | `/:brandId/brain/assets/:id/approve` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| POST | `/:brandId/brain/assets` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| POST | `/:brandId/brain/items/:id/approve` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| POST | `/:brandId/brain/items` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| POST | `/:brandId/brain/sync` | [apps/backend/src/brand-brain/brand-brain.routes.ts](../apps/backend/src/brand-brain/brand-brain.routes.ts) |
| POST | `/:id/claim` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| POST | `/:id/competitors` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| POST | `/:id/messages` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| POST | `/:id/retry` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| POST | `/` | [apps/backend/src/analysis/analysis.routes.ts](../apps/backend/src/analysis/analysis.routes.ts) |
| POST | `/` | [apps/backend/src/brand-brain/competitors.routes.ts](../apps/backend/src/brand-brain/competitors.routes.ts) |
| POST | `/` | [apps/backend/src/brand-brain/products.routes.ts](../apps/backend/src/brand-brain/products.routes.ts) |
| POST | `/` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| POST | `/audience-suggestions` | [apps/backend/src/brand-brain/business-context.routes.ts](../apps/backend/src/brand-brain/business-context.routes.ts) |
| POST | `/extract` | [apps/backend/src/brand-brain/products.routes.ts](../apps/backend/src/brand-brain/products.routes.ts) |
| POST | `/from-analysis/:id` | [apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| PUT | `/` | [apps/backend/src/brand-brain/business-context.routes.ts](../apps/backend/src/brand-brain/business-context.routes.ts) |
| PUT | `/profile` | [apps/backend/src/onboarding/onboarding.routes.ts](../apps/backend/src/onboarding/onboarding.routes.ts) |

### Environment variables

| Variable | Read in |
| --- | --- |
| `BETTER_AUTH_SECRET` | [apps/backend/src/brands/brand-access.ts](../apps/backend/src/brands/brand-access.ts) |
| `BRAND_BOARD_IMAGE_MODEL` | [apps/backend/src/brand-board/generate.ts](../apps/backend/src/brand-board/generate.ts) |
| `BRAND_BOARD_TEXT_MODEL` | [apps/backend/src/brand-board/generate.ts](../apps/backend/src/brand-board/generate.ts) |
| `BRAND_BRAIN_LOCAL_DIR` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `CONTEXT_DEV_API_KEY` | [apps/backend/src/analysis/context-dev.client.ts](../apps/backend/src/analysis/context-dev.client.ts) |
| `FIRECRAWL_API_KEY` | [apps/backend/src/analysis/create-service.ts](../apps/backend/src/analysis/create-service.ts)<br>[apps/backend/src/brand-brain/product-extraction.ts](../apps/backend/src/brand-brain/product-extraction.ts) |
| `NODE_ENV` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts)<br>[apps/backend/src/brands/brand-access.ts](../apps/backend/src/brands/brand-access.ts)<br>[apps/backend/src/brands/brand.routes.ts](../apps/backend/src/brands/brand.routes.ts) |
| `OPENAI_API_KEY` | [apps/backend/src/analysis/analysis.service.ts](../apps/backend/src/analysis/analysis.service.ts)<br>[apps/backend/src/analysis/create-service.ts](../apps/backend/src/analysis/create-service.ts)<br>[apps/backend/src/brand-board/run.ts](../apps/backend/src/brand-board/run.ts)<br>[apps/backend/src/brand-brain/audience-suggestions.ts](../apps/backend/src/brand-brain/audience-suggestions.ts) |
| `OPENAI_MODEL` | [apps/backend/src/analysis/analysis.service.ts](../apps/backend/src/analysis/analysis.service.ts)<br>[apps/backend/src/analysis/create-service.ts](../apps/backend/src/analysis/create-service.ts)<br>[apps/backend/src/brand-board/generate.ts](../apps/backend/src/brand-board/generate.ts)<br>[apps/backend/src/brand-brain/audience-suggestions.ts](../apps/backend/src/brand-brain/audience-suggestions.ts) |
| `SUPABASE_STORAGE_ACCESS_KEY_ID` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `SUPABASE_STORAGE_BUCKET` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `SUPABASE_STORAGE_ENDPOINT` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `SUPABASE_STORAGE_REGION` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `SUPABASE_STORAGE_SECRET_ACCESS_KEY` | [apps/backend/src/brand-brain/storage.ts](../apps/backend/src/brand-brain/storage.ts) |
| `TREG_TOKEN` | [apps/backend/src/competitors/meta-page-search.ts](../apps/backend/src/competitors/meta-page-search.ts)<br>[apps/backend/src/competitors/treg-social.ts](../apps/backend/src/competitors/treg-social.ts) |
<!-- docs-sync:end -->
