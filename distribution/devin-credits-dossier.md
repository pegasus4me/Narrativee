# Narrativee — Devin credits application

**One line:** Narrativee tells DTC brands which Meta ad angle to test next, and why, based on what is already working in their market — then produces the creatives for it.

**Site:** https://narrativee.com · **Stage:** product live, billing in place, founder-led sales on LinkedIn · **Team:** solo technical founder

---

## 1. Why this deserves credits (the 30-second version)

- **It is already built, not a deck.** ~85k lines of TypeScript, 649 commits since 23 Nov 2025, 60 backend test files (~16k lines of tests), deployed on Cloudflare + Render + Trigger.dev.
- **Money flows through it.** Stripe subscriptions, a microdollar credit ledger, idempotent webhooks, startup recovery of interrupted payments. Pricing is set: $80 and $150 a month.
- **The backlog is specific.** Section 7 lists the exact tickets the credits would pay for, each with a "done when". Nothing vague like "improve the AI".
- **Devin fits the work.** The remaining work is well-scoped backend and test work in a codebase with written docs (`docs/`, each file lists the code it covers) and a test runner that refuses to touch remote databases. That is the kind of task an autonomous agent finishes without supervision.

---

## 2. The problem

DTC brands spending $6k–$15k a month on Meta have no creative team. Every week they need new ad angles, because old ones fatigue. Today they find them by scrolling the Meta Ad Library, saving screenshots into swipe files and guessing.

- Research takes hours and is never systematic.
- Agencies and freelance strategists cost $2k–$5k a month, out of reach at this spend.
- AI ad generators produce images, but not the answer to *what is worth testing*. A creative with no hypothesis behind it is a wasted test budget.

**The real problem is not making ads. It is deciding which ads to make.**

## 3. The product

A workflow with two agents next to the brand owner:

1. **Brand Brain** — the brand's identity, rules, products (auto-extracted from the website), audience. Kept per brand.
2. **Campaign → creative file** — objective (sales, launch, leads, awareness), market, dates, offer.
3. **Strategist agent** — searches the Meta Ad Library and web research tools, finds real competitors, ranks their ads by how long they have run, and proposes angles. **Every angle cites the ads that justify it.**
4. **Approval** — the owner keeps the angles worth testing.
5. **Creative agent** — turns approved angles into static ad creatives, using chosen competitor ads as style references, with a canvas for revisions and export.
6. **Meta connection** — read-only link to the brand's ad account, daily insights sync.

**Free acquisition tool:** the public *Competitor Ad Check* (`/competitor-ad-check`) — enter a competitor, get their longest-running ads. It captures leads and feeds the funnel.

### What works today vs. what does not

| Piece | Status |
|---|---|
| Brand Brain, product extraction, onboarding | Live |
| Campaigns, creative files, angle approval | Live |
| Strategist research with cited evidence | Live, quality being measured |
| Creative production (Studio canvas) | Live |
| Stripe billing, credit ledger, 14-day trial | Live |
| Meta ad account connection + daily insights sync | Live (read-only) |
| Linking each creative to the live Meta ad | Partly built (`creative_ad_link`, `creative-match.ts`) |
| Results feeding back into the next angles | **Not built — this is what the credits fund** |

Being honest about the gaps is deliberate: Section 7 is exactly those gaps.

---

## 4. Why we win

| Alternative | What it gives | What it misses |
|---|---|---|
| Meta Ad Library | Raw competitor ads | No analysis, no "so what" |
| Swipe-file tools (Foreplay, Atria…) | Saved inspiration | No hypothesis, no link to your results |
| AI ad generators | Images from a product photo | No research, starts from zero every time |
| Agencies / freelancers | Human strategy | $2k+/month, slow, not repeatable |

**The moat is the loop**, not the image model: brand context + market evidence + the brand's own campaign results, accumulated campaign after campaign. A generator starts from zero each time. Narrativee starts each campaign from what the last one taught it. Leaving means losing everything learned about what sells your product — that is the retention mechanism.

---

## 5. Architecture

```
apps/web      Next.js on Cloudflare (OpenNext)
   │  cookie session, fetch to API
   ▼
apps/backend  Express 5, TypeScript strict, Docker on Render
   ├─ Postgres (Supabase) via Drizzle, hand-written SQL migrations, RLS on
   ├─ Supabase Storage (S3 API)       brand assets, product photos
   ├─ OpenAI                          analysis, angles, image generation
   ├─ context.dev / Firecrawl         website + product extraction
   ├─ treg                            approved research tools, Meta Ad Library search
   ├─ Meta Graph API                  OAuth, ad accounts, insights, Ad Library
   ├─ Stripe                          subscriptions, webhook before JSON parsers
   └─ Trigger.dev workers             long-running agent runs + cron jobs
```

**Background jobs:** `creative-harness` (on demand), `competitor-spying` (twice daily), `social-spying` (daily), `meta-insights-sync` (daily).

**Engineering choices that show it is built to last:**

- **Agent runs survive crashes.** The harness keeps a resumable checkpoint inside Trigger's 30-minute limit, holds a fenced lease so a stale worker can never overwrite a newer one, saves model output before running tools, and uses idempotency keys on every paid research call.
- **Cost cannot run away.** Hard $0.25 research budget per run and $0.10 ceiling per call, separate from customer credits. Every provider call reserves credits first and settles after.
- **Billing is defensive.** Integer microdollars, deduplicated retries, concurrent-reservation tests, webhook replay and reordering, startup recovery of abandoned operations. Billing refuses to turn on until prices, rates and test attestations are verified.
- **Safety.** Brand ownership checked on every brand route, private storage, no keys in the browser, the dev harness refuses any remote database.
- **Docs stay true.** Every doc in `docs/` declares the code it covers; route, table, env and job tables are generated (`pnpm docs:sync`).
- **LLM tracing** through Braintrust in development.

---

## 6. Business model

| Plan | Price | Credits / month | Max provider cost* | Gross margin at full use |
|---|---|---|---|---|
| Free trial | $0, 14 days | 400 | $4 | — |
| Starter | $80/mo ($768/yr) | 2,000 | $20 | **≥ 75%** |
| Pro | $150/mo ($1,440/yr) | 7,000 | $70 | **≥ 53%** |
| Custom / agency | Quote | — | — | multi-brand |

\*One credit = $0.01 of real provider cost (`CREDIT_MICRODOLLARS = 10_000`). Margins are the worst case where a customer burns every credit; average use is lower.

- **Why customers pay:** $80–$150 a month against a $6k–$15k ad budget and a $2k+ agency alternative. One avoided losing test pays for a year.
- **Expansion:** agencies and multi-brand owners (one account already supports several brands from the brand menu).
- **Target:** $1,000 MRR first milestone, then 10 paying customers with at least 6 coming back for a second campaign before scaling acquisition.

## 7. Go-to-market

- **ICP, hard filter:** DTC brand with 50–100 active ads in the Meta Ad Library (≈ $6k–$15k/month spend), no in-house creative team. Spend is not public, active ad count is, so every lead is qualified on a public number.
- **Channel: LinkedIn only** until it has real numbers. 10 outreach messages a day, each one opens with a true observation about the brand's own ads — no pitch.
- **Funnel:** LinkedIn post / DM → free Competitor Ad Check → 14-day trial → Starter.
- **Concierge onboarding:** first research run and Meta connection done together on the call; follow-up at 14 days on what was launched and what worked.
- **Pipeline today:** ~175 qualified prospects across 6 researched lists (wellness, supplements, LinkedIn batches), plus a lead-finder script.

### Milestones (targets, measured weekly)

| Metric | By 1 Jan 2027 | By 1 Mar 2027 |
|---|---|---|
| LinkedIn outreach sent | 400 (10/day) | 1,000 |
| Reply rate | ≥ 10% | ≥ 12% |
| Discovery calls | 25 | 60 |
| Trials started | 20 | 60 |
| Paying brands | 8 | 20 |
| MRR | $1,000 | $2,500 |
| Return for a 2nd campaign | ≥ 60% of payers | ≥ 60% of payers |
| Brands with Meta connected + a Narrativee creative live | 3 | 10 |

These are targets, not results. Progress against them will be shared as part of the build log.

---

## 8. Execution plan — what the Devin credits pay for

Ordered by what unlocks revenue and retention. Each ticket is self-contained, has an existing doc and test pattern to follow, and a clear "done when".

| # | Ticket | Done when | Why it matters |
|---|---|---|---|
| 1 | **Evaluation set for the strategist** — 10–15 real products, including known traps (homonym brand, thin category, slogan-only description) | One command runs the whole set and prints a scored report | Today tests mock the model; quality is unmeasured |
| 2 | **Per-run scoring** — deterministic coverage score + relevant-competitor rate + valid citations + LLM judge on angle specificity | Every run gets a comparable score; target >90% "good" runs | Turns "it feels better" into a number |
| 3 | **Regression gate** — the eval set runs on every prompt/model change in CI | A change that lowers the average cannot merge | Stops quality from silently decaying |
| 4 | **Ad library that grows by itself** — every ad a run finds goes into a deduplicated `ad_library` table with media downloaded (Meta URLs expire) and days-live tracked | Re-running a niche returns stored ads instantly; no broken images | Depth in each customer's niche, lower research cost |
| 5 | **Visible memory** — "What Narrativee learned" section in Brand Brain: winning/rejected angles, reasons, tracked competitors | Customer sees accumulated learning on their brand page | Creates the switching cost |
| 6 | **Weekly niche watch** — Trigger cron re-runs competitor research for each active brand | Each active brand gets a weekly "new in your market" digest | Product works in the background → retention |
| 7 | **Creative ↔ Meta ad attribution** — finish `creative-match.ts` so each live ad links to its creative, angle and run | ≥90% of launched Narrativee creatives matched automatically | First half of the closed loop |
| 8 | **Results into the harness** — the strategist reads CTR, cost per result and ROAS of the brand's past angles | New angle proposals cite the brand's own numbers | The loop: the moat |
| 9 | **"Next test to run" weekly recommendation** | Every connected brand gets one justified recommendation a week | The product's core promise, delivered automatically |

**Timeline:** tickets 1–3 in weeks 1–3, 4–6 in weeks 4–7, 7–9 in weeks 8–12.

**What I do while Devin builds:** sales. The playbook rule is 10 outreach messages a day before opening the code. Credits convert directly into founder time spent with customers instead of in the editor.

**How Devin will be set up to succeed:** strict TypeScript, `CLAUDE.md` coding rules, `docs/` per feature, `pnpm test:unit` and a billing test runner that create disposable local databases and refuse remote hosts — so Devin can run the full suite safely with no access to production.

---

## 9. Risks and how they are handled

| Risk | Mitigation |
|---|---|
| Small budgets give noisy results | Learn at the angle level, not per image; minimum data thresholds before calling a winner |
| Cold start — the loop pays off from campaign 2–3 | The first campaign must stand alone: cited angles + usable creatives on day one |
| Meta app review for real customer accounts | Advanced Access request for `ads_read` is on the critical path and handled by the founder, independent of the code |
| Public ad data has no ROAS | Never claimed. Ad longevity is shown as a signal, not as profit — stated in the product |
| Solo founder | Exactly why autonomous engineering credits have outsized leverage here |

---

## 10. The ask

Devin credits to execute tickets 1–9 over 12 weeks. In return: a public build log on LinkedIn of what Devin shipped in a production SaaS (with permission), and a case study once the closed loop is live.
