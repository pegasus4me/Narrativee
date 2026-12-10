# Creator gap — sources

Read 2026-12-10 through treg (`scrapecreators.x.v1-facebook-adlibrary-company-ads`, US, active ads), scored with the WINNERS skill (`analyze.py`). Runs in /private/tmp/claude-501/s/868276041895/scratchpad/runs-1210/.

| Category | Brand (anonymous on slides) | Page id | Active ads | Read | Creator share all | Creator share winners |
|---|---|---|---|---|---|---|
| Beauty | Jones Road Beauty | 107371600800343 | 929 | top 120 | 20% | 50% |
| Wallets | The Ridge | 176366735873065 | 1,956 | top 120 | 21% | 57% |
| Pet food | Open Farm | 614391685323748 | 95 | all 95 | 27% | 42% |
| Supplements | AG1 | 183869772601 | 1,251 | top 120 | 66% | 78% |

- "Winners" = concepts scored proven, scaling or long_runner. "Creator" = creator-style ad (partnership byline or a person talking), as detected by analyze.py.
- For the three big accounts only the first 120 ads in Meta's impression order were read, so shares are among their most-served ads.
- The slide 3 rule ("still running after 30 days") is advice for the reader's own account, not a measured number.

Keyword CREATORS delivers: the same all-vs-winners creator share for the commenter's competitors (WINNERS skill or the narrativee MCP `competitor_winners` → `summary.creatorShareAll` / `creatorShareWinners`).
