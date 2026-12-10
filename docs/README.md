# Narrativee internal docs

Start with [architecture](architecture.md), then the doc for the area you are changing.

| Area | Doc |
| --- | --- |
| System overview, DB tables, jobs | [architecture.md](architecture.md) |
| Web app (pages, API client) | [web.md](web.md) |
| Brands, site analysis, Brand Brain, onboarding | [brand-brain.md](brand-brain.md) |
| Studio: projects, canvas, campaigns, agents | [studio.md](studio.md) |
| Autopilot strategist: daily review, test proposals | [strategist.md](strategist.md) |
| Creative research harness | [creative-harness.md](creative-harness.md) |
| Meta account connection and performance | [meta-oauth.md](meta-oauth.md) |
| Ad Library search | [meta-ad-library.md](meta-ad-library.md) |
| MCP server for Claude: OAuth, tools, credits | [mcp.md](mcp.md) |
| Credits, Stripe, usage ledger | [launch/billing.md](launch/billing.md) |
| Production deployment | [launch/deployment.md](launch/deployment.md) |

## How these docs stay in sync

Each doc lists the code it describes in frontmatter:

```yaml
---
covers:
  - apps/backend/src/billing
---
```

- **Generated facts.** Between `<!-- docs-sync:start -->` and `<!-- docs-sync:end -->`, `scripts/docs-sync.mjs` writes the routes, pages, env vars, tables and background jobs found in the covered paths. Never edit that block by hand; run `pnpm docs:sync`. CI fails when it is stale.
- **Written explanation.** Everything outside the block is the *why*: flows, decisions, pitfalls. CI warns on a PR that changes covered code without touching the doc. A warning is not a failure. Update the doc, or ignore the warning if the change does not affect what the doc says.

To document a new area, create `docs/<area>.md` with `covers:` and an empty marker pair, then run `pnpm docs:sync`.
