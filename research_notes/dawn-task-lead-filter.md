# Dawn task: fixing the Meta spend filter in Narrativee's lead finder

Domain: paid social / growth for DTC brands on Meta.
Main tools: VS Code (Python), Meta Ad Library (browser), the lead-finder run in `distribution/lead-finder/runs/2026-11-21-icypeas/`.

## Starting point (true as of 2026-11-23, do not fix before recording)

- 52 brands passed the company-data filters (`survivors.txt`).
- `pick_page.py` matched each one to a Meta page: 27 high confidence, 12 medium, 5 low, 8 none.
  Some matches are plainly wrong: "Anywhere." matched "Watch anytime, anywhere", and "Royal Heritage Home" matched a church page.
- 33 of the 52 come back with 0 active ads. Only 7 land in the 25–200 band that `docs/research/rules.md` uses as the stand-in for $6k–15k/month in spend.
- Each ads pull only samples 30 ads (`ads/17.json`: 434 total, 30 returned), so the sample-based fields `distinct`, `old90` and `collated` in `picks.json` describe 30 ads, not the page.
- Meta returns `collation_id` / `collation_count` (variants grouped under one ad) and `total_active_time`, and the current scoring ignores both.

So the funnel says "7 qualified leads out of 52", and nobody knows how much of that is real.

## Expertise answer (what takes 2+ years and why)

The filter treats "number of active ads" as a measure of spend. Knowing when that stand-in lies comes from running Meta accounts, not from a course:

1. **Ad count runs in both directions.** Advantage+ catalog ads and dynamic creative show as one library entry covering dozens of variants, so a $15k/month brand can show 8 ads. On the other side, a brand that never pauses old ads shows 300 entries on a $3k budget. A beginner reads both counts at face value.
2. **Collation matters.** Meta groups near-duplicate ads under `collation_id`. Counting raw rows overstates the creative volume, while counting collations understates it for brands testing real variants. Picking the right unit means knowing how media buyers actually structure tests.
3. **Ad age is a spend signal.** An ad live for 90+ days on a small account usually means it's a proven winner being scaled. Many ads all younger than 7 days means aggressive testing, which needs budget. That reading comes from watching accounts, not from documentation.
4. **"0 ads" is ambiguous.** It could be a wrong page match, ads run from a creator's or agency's page (whitelisting), ads run only on Instagram under a different page, or a brand that really doesn't advertise. Each one needs a different fix, and only experience tells you which is likely for a given kind of brand.

How someone without that experience fails: they tune the 25–200 thresholds, get a tidier funnel, and keep sending InMails to brands that can't pay $80/month while dropping the brands that can.

## Workflow answer

### Phase 1: Diagnose the 33 zeros (hands-on, live)
- Load `picks.json` and split the zeros by match confidence.
- For about 10 of them, open the Meta Ad Library in the browser, search by brand and check the page.
- Sort each one into: wrong page / ads on another page (creator or agency) / truly not advertising.
- **Decision:** fix page matching by (a) requiring a domain match from the ad's landing URL, (b) requiring the Instagram handle to match the site stem, or (c) only allowing high-confidence matches and sending the rest to manual review. Choose based on what the 10 checks show, and say why.

### Phase 2: Choose the spend signal (the core decision)
- Pull the full ads for the pages in or near the band (not just the 30-ad sample), or accept the sample and say what it costs.
- Compare three named options on the same brands:
  1. raw active-ad count (current rule),
  2. distinct `collation_id` count,
  3. a mix: collations, plus the share of ads live 7+ days, plus the share live 90+ days.
- **Constraint that forces the choice:** each lead that passes costs Icypeas enrichment credits and one of a limited number of LinkedIn InMails, so false positives cost real money. Dropping a real ICP brand is cheaper than paying to contact a bad one, so lean toward precision.
- Explain which option fails on which kind of brand (catalog-heavy apparel vs a single-product supplement brand, for example).

### Phase 3: Build it
- Change `pick_page.py` for the matching fix and replace the ads_check scoring with the chosen signal. Keep the drop reasons logged the way `drops.csv` does.
- Update the rule text in `docs/research/rules.md` so it matches the code.

### Phase 4: Check the result
- Before running, write down a target, for example "at least 80% of the top 20 are true ICP".
- Hand-label 20–30 brands from a different batch (`prospects-linkedin-batch3.csv` or a fresh Icypeas pull) as ICP or not, using the Ad Library and the site. Do the labelling before running the new filter so the labels stay independent.
- Run old and new filters on that batch and compare precision in the top 20 plus the number of real ICP brands dropped.
- If it misses the target, say which phase-2 assumption broke.

## Recording beats (about what to say when)

1. 0:00: the problem in one sentence, plus the funnel numbers (52 → 7) and why you don't trust them.
2. Phase 1: open real pages live. Say aloud what each zero turned out to be. This is where viewers see the judgment.
3. Phase 2: put the three options side by side on the same brands. Name the brand that breaks each option.
4. Phase 3: write the code on screen, not pasted in.
5. Phase 4: state the target, run it, read the numbers and say what they mean, including if they're worse.

## Do not do before recording

- Don't open the zero-ad pages in the Ad Library or decide which matches are wrong. That's phase 1.
- Don't pre-write the new scoring code.
- Do make a copy of the run folder (for example `runs/2026-11-21-icypeas-dawn/`) so a rehearsal doesn't overwrite the starting state.
- Do prepare the held-back batch file (just the brand list, not labelled).
