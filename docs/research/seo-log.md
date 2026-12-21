# SEO autopilot log

## 2026-12-21 (ISO week 52, even: guide week)

- Health check still blocked: narrativee.com and www.api.narrativee.com return HTTP 403 from this session's network policy. Nothing was checked.
- `TREG_TOKEN` is still not set: no Search Console, no keyword volumes, no Facebook page lookups. Spent: $0.00.
- Still no pet ad gallery on `main` (no `/pet-ads`, no `pet-ad-brands.ts`, no `tests/pet-ad-gallery.test.ts`). Step 3 skipped again.
- Shipped: new guide `/guides/pet-food-advertising` (about 1,000 words, no statistics), added to `sitemap.ts` and linked from the footer (French label added). It targets "pet food advertising" (90/mo); it is not linked from `/pets` copy beyond a closing link.
- Checks: web `tsc` passes; `pnpm docs:sync` run. Backend `tsc` fails on a config deprecation (`moduleResolution=node10`, TS5107) unrelated to this change; the gallery test file does not exist.

### Next week's plan
1. Unblock network and `TREG_TOKEN`, then run the health check and a Search Console pull.
2. Week 1 of 2027 is odd: improve titles and descriptions of `/pets`, `/meta-ad-sizes` and the new guide from Search Console data.
3. Gallery: once its code is on `main`, add up to 2 brands.

## 2026-12-14 (ISO week 51, odd: on-page week)

**Status: blocked, log only.**

- Health check could not run: this session's network policy returns HTTP 403 for narrativee.com and www.api.narrativee.com. No page or gallery endpoint was checked.
- Paid data: `TREG_TOKEN` is not set, so no Search Console pull, no keyword volumes, no Facebook page lookups. Spent: $0.00.
- Repo mismatch: `main` (fe36eb8) has no pet ad gallery. There is no `/pet-ads` route, no `pet-ad-brands.ts` (web or backend), no `apps/backend/src/pet-ad-gallery` and no gallery tests, and `sitemap.ts` lists no gallery brands. Only `/pets`, `/meta-ad-sizes` and `meta-ad-specs.ts` exist. The gallery is probably on an unmerged branch (none exists on origin). Gallery steps (3, and guides linked from `/pet-ads`) were skipped.
- No SEO change shipped: without Search Console data or a live check, any copy change would be a guess.

### Next week's plan
1. Restore network access to narrativee.com for the routine, and set `TREG_TOKEN`.
2. Find or merge the pet gallery code, then run the health check on every `/pet-ads/<slug>`.
3. Week 52 (even): write one guide (for example `/guides/pet-food-advertising`) and add it to `sitemap.ts`.
