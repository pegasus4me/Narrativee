# Narrativee distribution playbook

Written 23 October 2026. Built for one founder with roughly 10–15 hours a week for distribution.

## The constraints that shape everything

- **Price is $19–$49/mo.** That's too cheap for long sales calls on every lead. Cold outreach only makes sense for the first ~10 customers, who teach us what to build. After that, leads have to sign up on their own (self-serve).
- **The buyer is a DTC founder running their own Meta ads.** They live on Instagram, X, Reddit and Shopify communities, and they respond to proof, not pitches.
- **The product makes the proof for us.** Narrativee can make ads for any brand from its website. Every channel below uses that: **show their ad, made by Narrativee, before asking for anything.**

## Lifecycle: what changes at each stage

Each stage has a goal, its main channels, seeds to plant for the next stage, and a test to pass before moving on. A test is a fact about retention or cost, not just a user count. More leads only help once the product keeps the users it gets.

| Stage | Goal | Main channels | Seeds for the next stage | Move on when |
| --- | --- | --- | --- | --- |
| **0 → 10 paid** | Learn who pays and why | Manual: ads-first outbound, DMs, calls, onboarding each customer yourself | Teardown posts (3/week), PostHog funnel events | 10 paid, and at least 6 of them export a second campaign in their second month |
| **10 → 100 paid** | Turn what you learned into channels that run without you | Free audit tool, teardown content, communities, launches (Product Hunt, directories), first SEO pages | Testimonials and case studies, affiliate program, Shopify app research | Most signups come from channels you're not doing by hand. Trial → paid is known. Monthly churn < 10% |
| **100 → 1,000 paid** | Grow on unit economics | Paid Meta ads (made with Narrativee), SEO generated from Ad Library data at scale, affiliates, partners (freelancers, agencies, newsletters), Shopify App Store | Agency / Custom plan, higher-priced tier | Cost to acquire a customer < 1/3 of what a customer pays over their lifetime |

**Rough paid-ads math:** an average of ~$30/mo kept for ~6 months gives ~$180 lifetime revenue, so a paying customer can cost at most ~$60 to acquire. Both numbers are guesses. Replace them with real ones from stage 2 before spending.

**Why plant seeds early:** content and SEO take 3–6 months to start paying off. If you only start them at 10 customers, stage 2 begins with nothing in place.

## The strategy for stage 0 → 10: one engine now, two that build over time

| Engine | What it does | When |
| --- | --- | --- |
| 1. Ads-first outbound | Gets the first 10 customers and learning | Now → first 10 paid |
| 2. Ad teardown content | Builds an audience that compounds | Start week 1, never stop |
| 3. Free ad audit tool | Turns strangers into signups automatically | Build in weeks 2–4 |

Everything else in this doc is an add-on, or a later bet once these three work.

---

## Engine 1 — Ads-first outbound (to reach the first 10)

The loop is in [first-10-clients-us-2026-10-23.md](first-10-clients-us-2026-10-23.md), and the first 20 leads are in [first-10-clients-us-batch-1.csv](first-10-clients-us-batch-1.csv).

1. **Find:** search the Meta Ad Library for brands with stale ads (1–5 ads live, or the same ad running for over 30 days).
2. **Make:** generate 3 ads per brand in Narrativee. It takes about 10 minutes each and tests the product at the same time.
3. **Send:** Instagram DM first, then email, then LinkedIn. 20–25 a day.
4. **Follow up:** on day 3 and day 7, then stop.

**Weekly quota:** 100 brands contacted. **Stop or change it if** reply rate is under 5% after 200 sends. If that happens, change the sample ads first, then the message, then the targeting.

## Engine 2 — "Ad teardown" content (an audience that compounds)

Post one format, again and again: **"This brand's Meta ad → what's working → our remake."**

- **Where:** X and LinkedIn (your founder account), plus Instagram carousels. The same post works on all three.
- **Cadence:** 3 posts a week to start, then daily once it's a habit (about 30 minutes each).
- **Format:** screenshot of a real ad from the Ad Library → 3 bullets on why it works or doesn't → 2–3 remakes made in Narrativee → "Want this for your brand? Free audit at narrativee.com/audit".
- **Tag the brand.** Each post doubles as a soft outreach message. Brands that reply go into the Engine 1 tracker.
- **Series ideas:**
  - "Stale ad of the week": a brand running the same ad for 6+ months.
  - Category roundups: "the 5 angles every coffee brand is running right now".
  - "I gave Narrativee only a URL" timelapses.
  - Build-in-public updates: MRR, what failed, customer quotes.

**Why it compounds:** each post adds followers, adds proof that the product works, and gives you something to link in every DM.

## Engine 3 — Free ad audit tool (cold traffic becomes leads)

This is a public page at `narrativee.com/audit`: **enter your store URL and get a free Meta ad audit.**

- **What they see:** their active ads and how stale they are, the top angles competitors are running, and **3 sample ads for their brand** that they can unlock with an email address. Download or edit happens in the product, which means signing up.
- **Why it's the best bet:** most of it already exists. Ad Library search is in `ad-references`, the site scan and Brand Brain are in `analysis` / `brand-brain`, and campaign generation is in `studio`. The audit is mostly a public front end on top of those, plus a cap on cost per visitor.
- **How it feeds the other engines:**
  - Every DM, post and reply links to it.
  - It works as a lead magnet in communities.
  - Every email it captures becomes a warm lead you can follow up personally.
- **Watch out for:** generation cost per anonymous visitor. Limit it to 1 audit per email or domain, and show sample ads only after the email is entered.

---

## Add-ons (use them, but don't rely on them)

- **Communities (2–3 hours a week).** r/shopify, r/FacebookAds, r/ecommerce, r/smallbusiness, Shopify founder Facebook groups, DTC Slack and Discord groups. Answer "my ads stopped working" posts with a real teardown. Never post a bare link; offer the audit only when someone asks.
- **Launch spikes (one-offs).** Product Hunt, Indie Hackers, BetaList, Hacker News "Show HN", and AI directories (There's An AI For That, Futurepedia, Toolify). Do these **after** the audit tool exists so the spike has somewhere useful to land. You also get backlinks.
- **Affiliates (after ~10 customers).** Offer 30% recurring commission to Meta-ads freelancers, Shopify freelancers and small DTC YouTubers or newsletters. At $19–49 that isn't much per account, so pitch it as "free creative for your clients".
- **Dogfooding on Meta ads (after activation works).** Run small Meta campaigns for Narrativee using ads made by Narrativee, and publish the results as content.

## Later bets (worth a look after first 10 customers)

- **Shopify App Store listing.** That's where DTC founders look for tools. It needs a Shopify app wrapper: real engineering work, but a durable channel.
- **SEO pages generated from Ad Library data.** For example "Best Meta ads for coffee brands (Oct 2026)" or "[Brand] Facebook ad examples", refreshed from Ad Library data. Slow to pay off, but it compounds.
- **Agencies.** A Custom plan for small Meta-ads agencies, once self-serve quality holds up on many different brands.

## What not to do yet

- Paid ads for Narrativee, before trial → paid conversion is measured.
- Cold email from narrativee.com. Use a separate sending domain.
- More than 3 engines at once. Doing each one consistently matters more than covering every channel.

---

## Weekly routine (~12 hours)

| Day | Engine 1 Outbound | Engine 2 Content | Other |
| --- | --- | --- | --- |
| Mon | Prospect 50 brands (1.5 h) | Write 3 teardowns (1.5 h) | Weekly numbers review (30 min) |
| Tue | Samples + 25 sends (2 h) | Post #1 | — |
| Wed | Samples + 25 sends, follow-ups (2 h) | Post #2 | Communities (1 h) |
| Thu | Samples + 25 sends (2 h) | Post #3 | — |
| Fri | Follow-ups, calls (1 h) | Repurpose to IG carousel | Build audit tool / product |

## Funnel to track every week

Count these the same way every week so you can compare:

| Stage | Outbound | Content | Audit tool |
| --- | --- | --- | --- |
| Reached | sends | impressions | visitors |
| Engaged | replies | profile visits / DMs | audits started |
| Lead | positive replies | inbound DMs | emails captured |
| Trial | trial signups | trial signups | trial signups |
| Activated | first ad exported | first ad exported | first ad exported |
| Paid | paid | paid | paid |

**Instrumentation gap:** PostHog only receives landing-page events today (`nav_clicked`, `start_creating_clicked`, `landing_presence`). There are no signup, first-creative or checkout events. Fix that before running engines 2 and 3, or there's no way to see which channel brings paying users. Tag every link with UTM parameters (`utm_source=x|linkedin|ig|reddit|dm|email`).

## Milestones

1. **First 10 paid:** outbound plus content. Talk to every one of them.
2. **First 30 paid / ~$1k MRR:** the audit tool and content bring at least half of all signups.
3. **100 paid:** add affiliates and the Shopify App Store. Cut whichever engine has the worst trial-to-paid rate.
