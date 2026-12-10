DOMAIN
Software Engineering (Brownfield Repos, CI/CD, Cloud & Infra)

GOAL
I will fix the lead-qualification stage of an existing Python lead-finder pipeline in my startup's repo, where 33 of 52 qualified brands wrongly show zero Meta ads and only 7 pass the spend filter. The fixed pipeline must match each brand to its correct Meta page and score ad spend from the full ad data instead of a 30-ad sample, so that at least 80% of its top 20 leads are true ideal customers on a hand-labeled holdout batch.

MAIN APP
VS Code (if not on the priority list, pick Cursor or another listed IDE)

SUPPORTING APPS
Meta Ad Library (browser), Terminal, Google Sheets

CHAIN
Start a new chain from existing work I bring: my own repo and its saved pipeline run from 2026-11-21.

EXPERTISE 1 OF 3: WHAT
1) Matching each brand to its Meta page in an existing pipeline, choosing between landing-URL domain matching, Instagram-handle matching and sending low-confidence matches to manual review. 2) Spotting that a paginated API sample (30 of up to 434 ads per page) skews every metric built on it, and changing the fetch to fix that. 3) Choosing the unit that measures spend: raw ad count, Meta's grouped ads (collation_id), or a mix that adds how long ads have been live. 4) Rewriting the scoring in existing code while keeping the drop-reason log the rest of the system relies on. 5) Building an evaluation with labels made before the new filter runs, measured by precision in the top 20.

EXPERTISE 2 OF 3: WHY
None of this is in the code or the API docs. The Ad Library returns plausible data even when the page match is wrong, so the bug never raises an error; you only catch it if you know how messy data from paid third-party APIs is in practice. Choosing the spend unit means knowing how DTC brands actually run Meta accounts: catalog and dynamic-creative ads appear as one entry covering dozens of variants, while brands that never pause ads pile up hundreds of old ones, so the ad count can be wrong in either direction. You learn that pattern from years of working with real ad accounts and data pipelines; it isn't taught anywhere.

EXPERTISE 3 OF 3: NOVICE
A less experienced engineer would treat the 33 zeros as real and tune the 25-200 threshold until the funnel looked healthy. They would compute metrics on the 30-ad sample without noticing it is cut off, and judge the result against labels made after seeing the output. The funnel would look better while the pipeline kept paying enrichment credits and LinkedIn InMails on brands that can't afford the product and dropping brands that can. I check the zeros against the live Ad Library first, so I know whether matching or scoring is broken before I change any code, and I measure the fix against independent labels.

WORKFLOW 1 OF 4: PHASES
1) Diagnose: split the 33 zero-ad brands by match confidence and check about 10 in the Ad Library, sorting each into wrong page, ads run from another page (a creator or agency), or not advertising. 2) Fix matching: the share of each failure type from phase 1 decides the matching rule, which I build in pick_page.py. 3) Choose the spend signal: on the correctly matched pages from phase 2, fetch the full ad data and compare the three units on the same brands. 4) Rewrite and validate: build the chosen signal into the scoring, then run the old and new pipelines on a holdout batch labeled beforehand. Each phase only works on what the previous one produced: comparing spend signals on wrong pages would be meaningless, and validation needs both fixes in place.

WORKFLOW 2 OF 4: RISING COMPLEXITY
Phase 1 is investigation in one dataset. Phase 2 changes a heuristic every later stage depends on. Phase 3 adds a data-completeness problem (the cut-off sample) and a modelling decision with no obvious right answer, where each option fails on a different kind of brand. Phase 4 ties it together with an independent check that can prove my own choices wrong.

WORKFLOW 3 OF 4: CONSTRAINTS AND DECISIONS
Cost per lead: every lead that passes uses paid Icypeas enrichment credits and one of a limited number of LinkedIn InMails, so I favor precision over recall in the spend signal and the matching rule, and send low-confidence matches to review instead of accepting them. API cost and pagination: full pulls cost money and time, which decides whether I fetch every page's ads in full or only for pages near the band edges. Stakeholder rule: the ICP in rules.md defines target spend as $6k-15k/month, so the new signal must still map to that and the doc must be updated to match the code. Target: at least 80% precision in the top 20 on the holdout, set before the run.

WORKFLOW 4 OF 4: CHANGES TO YOUR FILES
pick_page.py gets a new matching rule and confidence routing. The ad-fetch step gets full or targeted pagination. score.py replaces raw ad count with the chosen spend signal and keeps the drop reasons. picks.json, scored.json and the drop log are regenerated. docs/research/rules.md gets its ads_check rule rewritten. A new labeled holdout sheet is added, plus a small evaluation script that reports precision in the top 20 for old vs new.

STARTING INPUT
I start from a real, unfinished run of my startup's lead-finder pipeline (2026-11-21): the Python scripts that pick a Meta page for each brand and score it (pick_page.py, score.py), the raw company rows, the page-search and Ad Library results they produced, and the ICP rules doc they implement (rules.md). It's the right starting point because the output is visibly broken and nobody knows why: 33 of 52 brands that passed the company filters show zero Meta ads, several page matches are clearly wrong (a homeware brand matched to a church page), and every ad metric is computed on a 30-ad sample. The data is messy in the way real API data is, and the cause isn't diagnosed yet, so the recording shows the investigation, not a finished answer.

CHAIN VISION
Follow-on tasks could reuse the fixed matching and spend scoring in other parts of the pipeline: adding a cost-aware caching and retry layer for the paid API calls, moving the scripts into a scheduled, tested job with CI checks on the evaluation set, monitoring the filter's precision over time as Meta's data changes, extending qualification to other ad platforms such as TikTok, or using the qualified leads to test how outreach messages perform.
