# Narrativee web app

The Next.js app provides the Narrativee workspace and public site. Its local
development server runs on port 3010.

Run commands from the repository root:

```sh
pnpm --filter web dev
pnpm --filter web check-types
pnpm --filter web test:ci
pnpm --filter web build
```

See the [deployment guide](../../docs/launch/deployment.md) for release and
Cloudflare deployment steps.
