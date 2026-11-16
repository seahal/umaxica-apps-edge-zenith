# Edge development environment

Development runs directly on the developer's machine. The repository owns five standalone Hono
Workers: `app/apex`, `com/apex`, `org/apex`, `net/apex`, and `dev/apex`. The development container
and Podman Compose setup were removed on 2026-11-16
([ADR 028](../../adr/028-remove-development-container-and-compose.md)).

## Toolchain

Vite+ (`vp env`, the global CLI) installs Node.js and pnpm
([ADR 031](../../adr/031-use-vite-plus-for-node-and-pnpm.md)). It reads the versions from
`package.json` — `engines.node` and `packageManager` — which CI reads too; there is no `mise.toml`
and no pnpm self-download. Use `pnpm` directly; npm, npx, yarn and Bun are not used.

```bash
pnpm install
pnpm --dir app/apex run dev
```

## Environment variables

direnv loads shell environment variables from `.envrc`, then the git-ignored `.envrc.credential`
and `.envrc.local` ([ADR 029](../../adr/029-use-direnv.md)). There are no `.env` files. Worker vars
and secrets are not shell variables; they go in each unit's git-ignored `.dev.vars`.

## Credentials

Wrangler credentials are obtained interactively with `pnpm run login` or `pnpm run login:device`;
see [Wrangler authentication](wrangler-authentication.md). Other development credentials are
documented in [credential and secret management](credential-and-secret-management.md). Public Tunnel
hostnames must remain protected by Cloudflare Access; no way to run the Edge-owned Tunnel connector
is defined after the container removal ([Tunnel development](../operations/cloudflare-tunnel-development.md)).
