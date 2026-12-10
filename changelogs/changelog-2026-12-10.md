# Changelog, 2026-12-10

Everything that landed on `narrativee-dev` and `main` since `292b6d8` (pricing in USD, 14-day trial, competitor ad check).

## Strategist and creative harness

- **Results loop:** each angle's Meta results are read from the daily sync and judged against the account baseline (winner at ROAS ≥ 1.2×, loser at ≤ 0.6×, minimum spend before judging). Verdicts feed the next round.
- **Proactive next round:** when verdicts are in, the strategist proposes the next round, changing one thing per ad so the result says why.
- **Daily campaign check:** the strategist reviews every campaign each morning, not once. A campaign whose ads wait 2+ days shows a "launch them on Meta" nudge.
- **Account history:** `ads_read` history of the brand's own ads and results is part of the research.
- **Buyer pain and product research:** deep per-product research (Reddit, Amazon, Trustpilot, comments) before any angle; every angle cites a buyer voice.
- **Creative strategy method:** the agent is trained on the Creative Strategy SOP (missing beliefs, batches, iterating winners). Each angle now carries a `missingBelief` (6 doubts) that drives the ad format.
- **10 static ad formats**, chosen per angle.
- **2 hook variations per angle:** best hook plus the best runner-up, one retry each; an angle is done when at least one variation succeeded. The ad task limit went from 1 h to 2 h.
- **Pipeline test:** a two-round fake pipeline test (`tests/pipeline.test.ts`) covers research, angles, ads, verdicts and the next round.

## Campaign page and home

- **Campaign page:** finished ads come first; customers, competitors, bets and hooks are folded; each bet shows the doubt it removes.
- **Home campaigns list:** Needs you / Working now / Live, with a live step line and verdicts.
- **Performance beside each campaign:** spend, ROAS and purchases over the last 14 days, next to the revenue/spend sparkline.
- **Prompt bar** opens the conversation with the strategist.

## Fixes

- **A question no longer reopens a finished round.** A plain message to a finished round is refused (409); the box reads "Revise" and revising replaces the angles while ads already made stay. (This caused the "Placing bets…" page stuck for days.)
- **Stalled runs:** a run still queued after 10 minutes shows as failed ("nothing picked it up") with a Try again button.
- **Public ad check:** global cap of 200 new checks a day; the API trusts only `TRUST_PROXY_HOPS` proxies (default 1) so the client IP cannot be spoofed. Set it to 2 behind a CDN.
- **Home list load:** each campaign's latest round is cached for 2 minutes.
- **Trial length:** migration `0044_trial_14_days.sql` is now in the migration list.

## Removed

- The pet ad gallery (`/pet-ads` pages, `/api/public/pet-ads`, sitemap entries, its test).

## Repo and branches

- Only `main` and `narrativee-dev` remain. Features go on `narrativee-feature-<name>`, merge into `narrativee-dev`, get checked, then go to `main`.
- Old branches are kept as `archive/<name>` tags on GitHub.

## Needs attention

- 9 backend tests fail: 7 files import the old `Brand/` folder paths, plus 2 finding-label tests.
- 1 web test fails (campaign Meta status).
- Trigger.dev tasks are not deployed by CI; run `npx trigger.dev deploy` from `apps/backend` for the scheduled tasks to pick up these changes.
- Launching ads on Meta from the app (needs `ads_management` and app review) is not built yet.
