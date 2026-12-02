# Narrativee

**Narrativee is an intelligence system that tells performance marketers what creative angles to test next, based on what's already working in their market.**

> The current audience, problem and promise are in [VISION.md](VISION.md), and distribution is in [PLAYBOOK.md](PLAYBOOK.md). Where this README disagrees with them, they are right.

Narrativee is a workflow, not a single tool. Two agents work alongside the business owner: a strategist that studies the market and proposes creative angles, and a creative that turns the approved angles into ad creatives. Once those creatives run on the connected ad account, their results come back to Narrativee so the next campaign starts from what worked for that brand. The human remains the creative director at every step.

This README describes the vision first, then what works today. Several parts of the loop are not built yet; see [Current status](#current-status) before treating any step as available.

## Who it is for

DTC brands spending about $6k–$15k a month on Meta with no in-house creative team; the exact profile is in [VISION.md](VISION.md). Meta (Facebook and Instagram) ads come first; TikTok, Google, Threads and other platforms follow once the loop is proven on Meta.

They bring a brand, products and a campaign idea. They should not need a polished brief, prompting expertise or an agency.

## Why a workflow, not a generator

Generating ad images from a product photo is now a commodity: a general assistant can read a website, extract a product and produce creatives. Narrativee began as that kind of image studio and moved away from it because it offers no defensible advantage.

The advantage to build is the **loop**: brand context, market evidence and the brand's own campaign results, accumulated campaign after campaign. A generator starts from zero each time; Narrativee should start each campaign from what the previous ones taught it.

## The workflow

**Brand Brain → campaign → creative file → angles → approval → creatives → selection → live on Meta → metrics → learning.**

1. **Brand Brain.** The brand's identity, rules, products, audience and confirmed preferences, kept separately for each business.
2. **Campaign.** A campaign folder holds the objective (sales, product launch, leads or awareness), market, dates, platform and offer.
3. **Creative file.** An executable file for the product being advertised. It inherits the campaign objective and uses the selected product and Brand Brain.
4. **Angles.** The assigned strategist analyses competitors and the market, then proposes creative angles. No images are produced at this stage.
5. **Approval.** The business owner validates the angles worth pursuing.
6. **Creatives.** The creative agent produces 5–10 creatives, each tied to one approved angle, which the owner can refine.
7. **Selection and launch.** The owner picks the creatives to use and runs them in their Meta ad campaign.
8. **Metrics.** Because the Meta ad account is connected, each live creative's performance flows back into Narrativee.
9. **Learning.** The agents use those results to improve the angles and creatives of the next campaign.

One campaign can contain several creative files; one product can be tested through several angles.

## Current status

| Step | Status |
|---|---|
| Brand Brain, products, audience | Available |
| Campaign folders and creative files | Available |
| Strategist research and proposed angles | Early implementation; evidence quality still being validated |
| Angle approval | Available |
| Creative production from approved angles | Available in Studio; batch production of 5–10 creatives per file is not confirmed |
| Meta ad account connection | Read-only connection per brand; no performance sync |
| Linking a Narrativee creative to a live ad | Not built |
| Metrics flowing back to Narrativee | Not built |
| Learning from campaign results | Not built |
| TikTok, Google, Threads and other platforms | Not built |

This repository describes local development; see [deployment](docs/launch/deployment.md) before treating a feature as released.

## Research harness and agents

The harness runs in the background through Trigger.dev. Its lead strategist loads the campaign objective and context, selected product, Brand Brain and available prior research. It can search Narrativee's Meta Ad Library integration and approved Treg research tools, save evidence and activity, then consult a creative specialist before proposing angles. The interface currently labels the strategist **Atlas** and the creative specialist **Milo**. Users can inspect a run, pause or resume it, and review proposed angles.

The harness is still model-directed: competitor discovery and relevance checking are not a deterministic, fully validated sequence. A relevant advertiser can still return an irrelevant ad, so users should inspect the evidence and proposed angles. A provider fallback does not guarantee relevant results; an unavailable source must be reported as a limitation, not treated as proof that no ads exist.

For local setup, budgets, recovery behavior and verification, see [the creative harness guide](docs/creative-harness.md). For connecting a Meta account, see [Meta OAuth setup](docs/meta-oauth.md).

## Creative production

Studio retains the image-generation and canvas workflow: users provide a brief, product photos and references, generate static image creatives, request revisions and export. Brand Brain rules and product context guide production. Agent review can help check product fidelity, copy and brand fit, but it does not prove that a creative will convert.

## Brand Brain

Onboarding collects a **customer category** from a dropdown grouped by demographics, interests and behaviours, a **target segment** describing the specific people to reach, and **expectations for Narrativee** after adding a business. These are saved per brand in Brand Brain and remain editable under **Customers & expectations**. Existing customer profiles remain available as the target segment. Studio conversations, research handoffs, campaign planning and image review receive this context. User-provided audience context takes precedence over website inferences; it is not evidence of demand or performance, and the current creative brief can target a different audience or goal.

Brand Brain holds rules, inspiration, feedback, and images. Approved rules guide production; inspiration remains a reference. Explicitly saved feedback can guide later work, while conversations and canvas edits do not yet automatically update memory.

**Products** is a separate Brand Brain category. Save a product name, description, and multiple PNG/JPEG/WebP photos (upload, drop, or paste, up to 8 MB per photo). Products and their photos persist per brand and can be edited or removed. Product descriptions and associated photo IDs reach agent context; campaign planning can inspect supplied photos and select relevant references. Product facts are not universal brand rules, and generation should not mix different products. Shopify catalog import is planned; it is not part of this release.

The onboarding **Your brand** step includes **Extract products**. It uses context.dev (or Firecrawl as the fallback) to read the brand website and up to three linked product pages, then imports up to four products with titles, descriptions and up to three private photos each. Users can review, edit, add photos or add products manually before continuing. Repeated extraction preserves existing descriptions and does not restore archived products or photos; unreadable pages and photos produce warnings. This is a bounded starter import, not a full catalog sync.

Feedback applies to the current campaign first. Agents should suggest reusable preferences with a clear confirmation such as **“Remember this for this brand?”** A correction such as “use less text on this ad” should not silently become a rule for every future campaign. Confirmed preferences stay specific to the relevant brand. The suggested-preference confirmation flow remains to be implemented.

## Next building blocks

The loop depends on three pieces that do not exist yet, in this order:

1. **Attribution.** Link each Narrativee creative to the Meta ad that runs it. Publishing the ad from Narrativee gives the cleanest link but requires `ads_management` and Meta app review; the current connection only has `ads_read`.
2. **Performance sync.** Read each linked ad's metrics from the connected account on a schedule.
3. **Learning.** Feed those results into the strategist and creative agents for the next campaign.

Other platforms come after the loop is proven on Meta.

## Risks to the vision

- **Small budgets mean noisy data.** A small business running a few creatives on a modest daily budget produces few conversions. Learning should start at the level of angles rather than individual visuals, and must not treat chance results as lessons.
- **Cold start.** The loop only pays off from the second or third campaign, so the first campaign must be worth paying for on its own: relevant angles and usable creatives.
- **Cross-brand learning.** Aggregated, anonymised lessons by category could strengthen the loop beyond one brand's data, but would require explicit consent and must never leak one brand's context into another's.
- **Public evidence has limits.** Meta Ad Library research provides public competitor examples. It does not expose commercial conversions or ROAS. Meta's EU/UK impression estimates are not currently collected by the harness; a CPM-based spend estimate would be a model, not observed spend.

## Subscription and cost directives

Keep **monthly subscriptions with credits**. Show the expected credit cost before generation approval, including agent reviews and possible corrections. Measure the full cost of a real campaign package: research, planning, image generation, reviews, revisions, and failed attempts.

The existing catalog defines Starter at $19/month with 500 credits and Pro at $49/month with 1,500 credits. These configured prices and allowances do not prove the economics of the agreed campaign package. Verify representative usage before promising a number of campaigns per month, and confirm that the trial can support a useful evaluation of the workflow. See [billing rollout and verification](docs/launch/billing.md).

## Customer validation

Test **two real campaign briefs with each of five small businesses**. Compare against each customer's existing workflow, including Zeely or an agency where they already use one.

Measure:

- Whether the customer actually uses the finished creatives in a live campaign.
- Human time spent briefing, correcting, and approving, including help from the founder.
- Revision rounds and repeated feedback, especially on the second campaign.
- Cost per accepted creative, including retries and corrections.
- Whether the second campaign needs less correction or performs better than the first, once metrics flow back.
- Whether the customer returns with another real brief and pays.

The agreed early success test is **at least three of five customers returning and paying, with an observable reduction in effort or corrections**. This is a proposed learning threshold, not market-wide proof. Positive reactions to the agent conversation or demo are insufficient if the customer still has to redesign the work elsewhere.

## What is not complete yet

- The loop from live Meta performance back to Narrativee: attribution, performance sync and learning (see [Next building blocks](#next-building-blocks)).
- Competitor discovery and relevance checking need stronger structured stages. Research can still return adjacent or irrelevant ads, and a working provider does not guarantee good evidence.
- Automatic publishing, video/UGC production, platforms beyond Meta, and a hands-off autopilot that launches and optimizes paid campaigns are not supported.

Narrativee is in development. Validate research evidence and generated work with users before relying on it for campaign decisions. See [roadmap.md](roadmap.md) for implementation priorities and [deployment](docs/launch/deployment.md) for release checks.
