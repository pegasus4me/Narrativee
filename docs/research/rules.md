# Lead agent rules

These are the rules the agent follows when it finds, qualifies and drafts outreach for leads from [icp.md](icp.md). They are instructions, not guarantees: every threshold is a number, every drop is logged, and one person owns the stop.

```text
pause          if distribution/PAUSE exists, do nothing and say so. Owner stops everything with: touch distribution/PAUSE
owner          Safoan owns every threshold below and is the only one who can change them or remove PAUSE

source         company counts and rows only from treg; always run the free count endpoint first
spend_cap      stop and ask if a run will cost more than $5, or if the treg balance cannot cover it

hard_filters   drop unless: US, Canada, UK, Europe or Australia · 1-20 employees · private · DTC physical products ·
               not fashion (apparel, footwear, jewelry, bags, accessories) · not an agency, dropshipper,
               local service, lead-gen or Amazon-first business
ads_check      count active ads in the brand's home country in the Meta Ad Library by view_all_page_id,
               never by keyword search
               pass if 1-200 active ads (50-100 = tier A, 25-49 or 101-200 = tier B, 1-24 = tier C);
               drop at 250+; a 0 is only trusted on a high-confidence page match, else mark it unverified
icp_check      pass if fit >= 0.5, fit = checks met / checks the row can answer, checks =
               runs Meta in-house or with one freelancer · no creative strategist or in-house creative team ·
               live ads show one angle on repeat, duplicates or old winners still running
               (one cheap enrichment first if fewer than 2 checks can be answered)
people         only on rows that passed ads_check and icp_check; one person per brand, the one who picks
               the weekly creative test: founder, CMO, Performance Marketing Manager, media buyer
               or creative strategist (Apollo seniority founder or manager)
dedupe         drop a brand already in any distribution/prospects-*.csv with a sent_on date in the last 30 days;
               never contact two people at the same brand in the same week

drops          log every dropped row in distribution/drops.csv with brand, step and reason
channel        LinkedIn first; email is a second touch only for leads who did not reply on LinkedIn
email_lookup   find work email by full name + domain (treg routed, max $0.01 per lookup), then verify;
               keep only valid emails, mark catch-all as a guess, drop invalid; no phone lookups
message        written fresh per lead from its live ads (no template); give before asking, in this order:
               1. the insight itself (what repeats, on how many ads, since when, why it likely wears out)
               2. one concrete swap they can make this week, using an ad they already run
               3. a question answerable in ten seconds (e.g. do you test new creative monthly or quarterly?)
               never offer to send something later ("want me to share", "open to a proposal"): that asks for
               a reply, a wait and an evaluation before any value; only claim what was checked in the Ad Library
               no product, no link, no call request, subject + note <= 300 characters, no possessive 's
measure        InMail shows no opens; judge the first line by accepted vs no response, the offer by replies;
               if most go unanswered, change the subject and first line before the body
approve        the owner approves every message before it is sent; the agent drafts, it never sends
volume         at most 10 approved messages per day; one follow-up after 4-5 days, then stop

stages         a lead moves forward only on evidence, logged with a date:
               qualified (passed icp_check) → contacted (owner sent it) → replied → call booked →
               call done (pain score 1-5, current alternative, Meta spend, who decides) → manual test
```

## Why these numbers

- **25–200 active ads** is the proxy for $6–15k/month on Meta. It's the only filter that tracks spend, and no company-data provider can apply it, so it runs brand by brand.
- **fit ≥ 0.5** means at least 2 of the 3 checks when all 3 can be answered. Raising it shrinks the list quickly. Change it only after a first run shows how many rows pass at each level.
- **10 messages a day** keeps each message researched, and reaching the validation goal of 15–20 calls takes about 150–300 messages.
- **The owner approves every message** because the agent would otherwise act at volume on whatever these rules leave open.
