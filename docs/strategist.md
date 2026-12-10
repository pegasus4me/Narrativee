---
covers:
  - apps/backend/src/strategist
  - apps/backend/src/trigger/strategist-review.ts
  - apps/backend/src/brand-brain/strategist.routes.ts
---

# Autopilot strategist

The strategist is the part of Narrativee that does the job a brand hires a creative strategist for: deciding what to test next on Meta and why. Monitoring ([Brand Brain](brand-brain.md): listening, competitor watching, market trends) gathers findings; the strategist reads them every day, keeps a running strategy for the brand, and proposes a test when the evidence is there. Nothing is made until the brand clicks **Start this test**.

## Flow

1. **Daily review** (`trigger/strategist-review.ts`, 10:00 UTC, after every side of monitoring has run). For each owned brand with the monitoring switch on (`competitor_spying`), `reviewForOwner` loads what the strategist reads (`loadReviewMaterials`): the brand, its customer profile and products from the Brand Brain, the voice summary (8 biggest themes), the 40 newest research-timeline findings (the same events the home shows, from `loadResearchTimeline`), its campaigns with their progress, the proposals still waiting, and the strategy from the last review. Turning monitoring on also runs one review right after the switch-on listening and trends passes finish, so a new brand gets a first read the same minute.
2. **Quiet days.** When no finding appeared since the last review, the review is skipped: no model call, no new row. The home keeps showing the last note.
3. **The model's answer** (`strategist-review.ts`, one structured call): a note for the team (what changed, or that the day was quiet), the rewritten strategy (summary, up to five learnings, up to five signals it is watching), and up to two new proposals. The prompt treats a test as a small bet to learn from: when nothing is waiting it proposes at least one if any finding supports a clear message for a product, strongest when two sides agree (a rising search and a competitor pushing the same need). Problems ads cannot fix, such as late deliveries, go in the note and learnings rather than blocking a test. It must not repeat a waiting proposal or the angle of a campaign that already has research or ads.
4. **Checks before saving** (`checkReview`). A proposal keeps only evidence ids the model was shown; one with no valid evidence is dropped, since the team could not check why it was made. An unknown product becomes brand-wide (null). At most three proposals wait at once, and a review adds at most two (`freeSlots`). Each kept finding is stored on the proposal as `{eventId, feed, source, label, url}`, so the card can link and show its logo even after the timeline moves on.
5. **The home** (`StrategistBlock`) shows the latest note and when it was written, each waiting proposal as a card (product, title, angle, why now, the findings with their logos and links, what a win looks like), and the running strategy folded under "Your strategy". Above the campaigns, "Ads made by your strategist" (`PerformanceSummary`, brand scope, last 30 days) gives the Meta revenue, spend, ROAS, purchases and cost per purchase of the creatives linked to Meta ads, with a revenue/spend trend; it stays hidden until those ads have spend.
6. **Start this test** (`POST .../strategist/proposals/:id/start`) creates a campaign named after the proposal (goal "sales") and one creative for its product, and marks the proposal started with its campaign. A second click that loses the race deletes the campaign it just made and gets a 404. The response carries a research brief (title, angle, why now, hypothesis, win, cut to the 1,000-character steering limit). The web sends it as the first direction of the creative (`/harness/message`), which launches research; when research cannot start (no product, or no competitor with a Meta page), the brief waits on the creative and research starts as soon as a product is chosen. Research reuses the competitor ads monitoring already stored, writes as many executions of the proposal's angle as the evidence supports, approves them itself, and a background job makes one ad from each on the server, so the brand can close the page (see [Creative strategy](creative-harness.md)). The only click is **Start this test**.
7. **Not now** (`POST .../dismiss`) marks the proposal dismissed; it no longer counts against the three waiting.

## Talking to the strategist

The home prompt bar is a conversation with the strategist, not a campaign launcher: typing never creates anything. Sending a message opens the conversation in a column that slides in from the right (`StudioPanel` with `width="side"`), so the home stays an overview; a **Conversation** button under the bar reopens it and says when a test is waiting. Each message (`POST .../strategist/chat`, at most 1,000 characters) makes one structured call (`strategist-chat.ts`) that reads the same material as the daily review, today's date, the last 12 messages and the team's words, and returns a reply, up to six quick answers the team can tap (`strategist_message.choices`; only the latest question shows them) and at most one test. In a plain message the strategist proposes a test once it knows the product and what the ads should say, asking one question at a time until then. Typing `/` in the prompt lists the commands (`strategist-commands.ts`); `/campaign` (`CAMPAIGN_COMMAND`, words after it count as already given) sets a campaign up step by step like the New Campaign form: one question at a time, skipping what the conversation already settles, for the product, the campaign name, the objective, the platform (Facebook or Instagram), the markets, then dates and offer together, which can be skipped. Either way it chooses the message of the ads itself from the findings, revises the test when the team asks and simply answers questions. The setup is stored on the proposal (`strategist_proposal.campaign`: name, goal, context) after `checkCampaign` applies the form's rules: country codes are kept only when valid, and dates or a discount the form would refuse are dropped rather than the campaign. The card shows it above the test, and **Start this test** creates the campaign with that name, objective and context; the creative is named after the test. A test proposed without `/campaign`, like a daily proposal, has no setup and starts as a "sales" campaign named after itself. A chat test is checked like a review's (`checkProposal`), except it may have no finding behind it, since the idea is the team's. It is stored in `strategist_proposal` with no `review_id`, so it shows only in the conversation, never in the daily list or its three-waiting limit. A new test replaces the conversation's last one while that one is still open (it is dismissed). Messages live in `strategist_message`, per brand; `GET .../chat` returns the 40 newest, oldest first. The card and its **Start this test** / **Not now** work exactly like a daily proposal. Each reply is billed to the brand owner as one `strategist_chat` operation; when the model is unavailable the route answers 503 and the web keeps the team's words in the bar.

Each review is billed to the brand owner as one `strategist_review` operation, keyed `strategist-review:<brand>:<pass>` like listening (by the hour, or by the minute for switch-on passes). Without `OPENAI_API_KEY` the task skips.

## Not built yet

- Learning from results: reading a started test's Meta results after about a week and writing a verdict into the strategy.
- The strategist choosing the campaign goal instead of "sales".

<!-- docs-sync:start -->
<!-- Generated by scripts/docs-sync.mjs from `covers`. Do not edit by hand. -->

### Background jobs

| Task id | Schedule | Source |
| --- | --- | --- |
| `strategist-review` | on demand | [apps/backend/src/trigger/strategist-review.ts](../apps/backend/src/trigger/strategist-review.ts) |

### Environment variables

| Variable | Read in |
| --- | --- |
| `OPENAI_API_KEY` | [apps/backend/src/strategist/chat-with-strategist.ts](../apps/backend/src/strategist/chat-with-strategist.ts)<br>[apps/backend/src/strategist/review-for-owner.ts](../apps/backend/src/strategist/review-for-owner.ts)<br>[apps/backend/src/trigger/strategist-review.ts](../apps/backend/src/trigger/strategist-review.ts) |
| `OPENAI_MODEL` | [apps/backend/src/strategist/chat-with-strategist.ts](../apps/backend/src/strategist/chat-with-strategist.ts)<br>[apps/backend/src/strategist/review-for-owner.ts](../apps/backend/src/strategist/review-for-owner.ts) |
<!-- docs-sync:end -->

## Results and the method

- The daily review also reads each campaign's newest round: every angle with its Meta verdict, spend and ROAS (`latestRoundVerdicts` in `angle-results.service.ts`), so its learnings record what won and lost and it never proposes a new test for an angle already running in a campaign. The next round stays the brand's one click on the home.
- A campaign whose ads were made two or more days ago and are not live shows "N days since the ads were made: launch them on Meta" under Needs you (`adsWaitingDays` on the latest round).
- `studio/harness/creative-strategy-sop.ts` is the creative method the agents share (the creative specialist, the lead and the daily review): the message comes before the hook and format, each angle installs the first belief its buyer lacks, the doubt picks the ad type and format, and a winner is iterated one change at a time. Each angle carries it as its own `missingBelief` field (one of `no_need`, `tried_before`, `disbelief`, `legit`, `expensive`, `not_for_me`, required by `angleSchema`): the campaign page lists it under each bet ("Doubt it removes"), and later rounds and the daily review read it next to the angle's verdict, so a winner can be iterated on its belief, buyer or desire. Runs from before the field show nothing.

