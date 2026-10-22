# Meta ad account connection

Open **Workspace → Integrations** with a saved brand selected, connect Meta, and choose an ad account. Each brand has its own connection. Access is read-only; performance reporting and linking creatives to ads are separate work.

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
- Reconnecting clears the selected account so it can be chosen from the newly authorized account. Cancellation or a failed exchange preserves the previous connection.
- This OAuth connection is independent of the server-level `META_ACCESS_TOKEN` used for public Ad Library searches.

## Verification

Run `pnpm --filter backend exec node --import tsx --test tests/meta-oauth.test.ts` for provider/encryption checks and `pnpm --filter backend exec node --import tsx scripts/run-billing-tests.ts meta` for the disposable local Postgres HTTP flow. The latter requires `LOCAL_DATABASE_URL` pointing to local Postgres.

Before rollout, complete real consent with a configured Meta app, select an accessible ad account, cancel/retry consent, reconnect after revocation, and disconnect. Mocked tests do not verify Meta app review or live provider behavior.

Meta distinguishes [application modes](https://developers.facebook.com/documentation/development/build-and-test/app-modes) from [application states](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/app-states). Development mode permits testing by people with an app role; an inactive, archived, or restricted application is a separate condition. If an administrator receives “Application inactive,” inspect the application's state and available recovery actions in Meta rather than assuming the administrator lacks a role. The login error alone does not establish the underlying state or restriction.
