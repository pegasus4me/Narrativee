---
covers:
  - apps/backend/src/meta
  - apps/backend/src/trigger/meta-insights-sync.ts
---

# Meta ad account connection

Connect Meta from the optional **Ad account** step of onboarding (step 4, after the brand) or later from **Workspace → Integrations** with a saved brand selected, then choose an ad account. Each brand has its own connection. Access is read-only; performance reporting and linking creatives to ads are separate work.

## Setup

1. Create a Meta app with Facebook Login for Business and Marketing API access. Create a **User access token** login configuration with `ads_read`; copy its configuration ID. This implementation exchanges the authorization code for a long-lived user token. System-user configurations are not supported by this flow.
2. Register the exact production OAuth redirect URI: `https://www.api.narrativee.com/api/meta/callback`. For local development the API sends `http://localhost:3002/api/meta/callback`; Meta automatically permits HTTP localhost redirects in development mode and asks you not to add them to the redirect allowlist. The callback must match the backend origin configured below. Enable the web OAuth login flow in Meta's app settings.
3. Set backend-only `META_APP_ID`, `META_APP_SECRET`, `META_LOGIN_CONFIG_ID`, and `ENCRYPTION_KEY` (64 hexadecimal characters; generate with `openssl rand -hex 32`). Preserve the encryption key across deployments; changing it requires reconnecting stored accounts.
4. Set `BACKEND_URL` to the public backend origin and `WEB_APP_URL` to the frontend origin (`http://localhost:3010` for this repository's local web server). Production requires HTTPS. No Meta secret or access token belongs in a `NEXT_PUBLIC_*` variable.
5. Apply the additive migration with `pnpm --filter backend db:migrate-brands`, then restart the API and web app.

Use an app administrator/developer/tester and an accessible ad account for development. Connecting other customers requires the appropriate Meta app access and review; Meta documents Advanced Access for accessing other people's ad accounts in its [official Marketing API collection](https://www.postman.com/meta/facebook-marketing-api/collection/0zr4mes/facebook-marketing-api-mapi). See also [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/facebook-login-for-business/) and [long-lived user tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived/).

## Behavior

- OAuth state is random, hashed in the database, bound to the signed-in user and brand, expires after ten minutes, and is consumed once. An HttpOnly, SameSite=Lax cookie binds the callback to the browser that started it.
- Tokens stay on the API, encrypted with AES-256-GCM and authenticated against the brand ID. The browser receives only connection metadata and sanitized account fields. Graph calls use bearer authentication, app-secret proof, fixed Meta endpoints, and timeouts. Token exchange secrets are sent in POST bodies.
- The account picker supports pagination and verifies the selected account through Meta before saving. Expired tokens require reconnecting; revoked tokens produce a reconnect message when Meta is queried. There is no background refresh or performance sync.
- Disconnect removes this brand's stored credentials and pending authorization attempts. It does not revoke the Meta app's permissions globally, since the same Meta account may serve another brand. Users can remove the app in Meta Business Integrations to revoke all access.
- `POST /connect` accepts an optional `returnTo` (`integrations` by default, or `onboarding`). It is kept in a second HttpOnly cookie scoped to the callback, and the callback redirects to that page with `?meta=connected|cancelled|failed`. Onboarding reopens at the Ad account step when it sees `meta`.
- Reconnecting clears the selected account so it can be chosen from the newly authorized account. Cancellation or a failed exchange preserves the previous connection.
- Each research run reads the connected account's last 12 months once (`account-history.service.ts`): one ad-level insights request for each ad's totals (spend, impressions, link clicks, 3-second video plays, purchases and their value, on the account's attribution setting), then the copy and format of every ad that spent, 50 ids per request. `account-history.ts` digests it without AI: the account's ROAS, cost per purchase, link CTR and video hook rate; ads judged only after twice the cost per purchase in spend ($50 floor); winners at 1.2× the account's ROAS or more and losers at 0.6× or less (link CTR when the account tracks no purchases), up to eight each by spend; and results per format. No connected account or no spend gives null.
- This OAuth connection is independent of the server-level `META_ACCESS_TOKEN` used for public Ad Library searches.

## Verification

Run `pnpm --filter backend exec node --import tsx --test tests/meta-oauth.test.ts` for provider/encryption checks and `pnpm --filter backend exec node --import tsx scripts/run-billing-tests.ts meta` for the disposable local Postgres HTTP flow. The latter requires `LOCAL_DATABASE_URL` pointing to local Postgres.

Before rollout, complete real consent with a configured Meta app, select an accessible ad account, cancel/retry consent, reconnect after revocation, and disconnect. Mocked tests do not verify Meta app review or live provider behavior.

Meta distinguishes [application modes](https://developers.facebook.com/documentation/development/build-and-test/app-modes) from [application states](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/app-states). Development mode permits testing by people with an app role; an inactive, archived, or restricted application is a separate condition. If an administrator receives “Application inactive,” inspect the application's state and available recovery actions in Meta rather than assuming the administrator lacks a role. The login error alone does not establish the underlying state or restriction.

## Reference

<!-- docs-sync:start -->
<!-- Generated by scripts/docs-sync.mjs from `covers`. Do not edit by hand. -->

### HTTP routes

| Method | Path (relative to mount) | Source |
| --- | --- | --- |
| DELETE | `/brands/:brandId/creative-links` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| DELETE | `/brands/:brandId` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| GET | `/brands/:brandId/ad-accounts` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| GET | `/brands/:brandId/ads` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| GET | `/brands/:brandId/creative-performance` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| GET | `/brands/:brandId` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| GET | `/callback` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| POST | `/brands/:brandId/connect` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| POST | `/brands/:brandId/creative-performance/sync` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| PUT | `/brands/:brandId/ad-account` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| PUT | `/brands/:brandId/creative-links` | [apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |

### Background jobs

| Task id | Schedule | Source |
| --- | --- | --- |
| `meta-insights-sync` | `0 5 * * *` | [apps/backend/src/trigger/meta-insights-sync.ts](../apps/backend/src/trigger/meta-insights-sync.ts) |

### Environment variables

| Variable | Read in |
| --- | --- |
| `BACKEND_URL` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `BETTER_AUTH_URL` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `ENCRYPTION_KEY` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `FRONTEND_URL` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `META_APP_ID` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `META_APP_SECRET` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `META_LOGIN_CONFIG_ID` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
| `NODE_ENV` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts)<br>[apps/backend/src/meta/meta.routes.ts](../apps/backend/src/meta/meta.routes.ts) |
| `WEB_APP_URL` | [apps/backend/src/meta/meta-oauth.ts](../apps/backend/src/meta/meta-oauth.ts) |
<!-- docs-sync:end -->
