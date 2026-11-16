![GitHub last commit (branch)](https://img.shields.io/github/last-commit/seahal/umaxica-apps-edge-zenith/main)

# Umaxica Apps Edge Zenith

（ ＾ν＾） Hello, World!

The edge layer of Umaxica: a multi-domain monorepo of Cloudflare Workers —
fifteen TanStack Start frames and two Hono apex Workers (`net/apex`,
`dev/apex`) — spanning three domain families: `umaxica.com` (corporate),
`umaxica.app` (service), and `umaxica.org` (staff), plus the `umaxica.net` and
`umaxica.dev` apexes. The bare `umaxica.{app,com,org}` apex hostnames are not
owned by this repository (see below). Every
deployment unit builds with Vite, runs on workerd, and implements one shared
script contract; nothing here deploys anywhere but Cloudflare Workers.

## EDGE Family

Sibling repositories split out of this one:

- [umaxica-apps-jump](https://github.com/seahal/umaxica-apps-jump) — controls
  the Umaxica TLD apexes, keeping open-redirect defense in its own deployment.
- [umaxica-apps-edge-core](https://github.com/seahal/umaxica-apps-edge-core) —
  future home of the TanStack Start cores once they outgrow this repository;
  created but not yet populated.
- [umaxica-apps-edge-away](https://github.com/seahal/umaxica-apps-edge-away) —
  planned standalone system for the outbound cushion (interstitial) pages that
  jump does not implement yet; no core yet.

## Prerequisites

- Node.js 26.13.1 — Active LTS "Lithium" (declared in
  `package.json#devEngines.runtime`)
- [pnpm](https://pnpm.io/) 12.11.2 (declared in
  `package.json#devEngines.packageManager`) — the
  ONLY package manager; `pnpm-lock.yaml` is the only lockfile and
  `test/package-manager-invariants.test.ts` enforces both

## Workspaces

Twenty deployment units, all in `pnpm-workspace.yaml`:

| Package    | Role                | Domain             | Dev Port |
| ---------- | ------------------- | ------------------ | -------- |
| `com/apex` | Apex/static worker  | `umaxica.com`      | 5101     |
| `com/info` | Corporate info      | `info.umaxica.com` | 5103     |
| `com/core` | Corporate app       | `umaxica.com`      | 5105     |
| `com/docs` | Corporate docs      | `docs.umaxica.com` | 5106     |
| `com/news` | Corporate news      | `news.umaxica.com` | 5107     |
| `com/help` | Corporate help      | `help.umaxica.com` | 5108     |
| `net/apex` | Network apex worker | `umaxica.net`      | 5201     |
| `org/apex` | Apex/static worker  | `umaxica.org`      | 5301     |
| `org/info` | Staff info          | `info.umaxica.org` | 5303     |
| `org/core` | Staff app           | `umaxica.org`      | 5305     |
| `org/docs` | Staff docs          | `docs.umaxica.org` | 5306     |
| `org/news` | Staff news          | `news.umaxica.org` | 5307     |
| `org/help` | Staff help          | `help.umaxica.org` | 5308     |
| `app/apex` | Apex/static worker  | `umaxica.app`      | 5401     |
| `app/info` | Service info        | `info.umaxica.app` | 5403     |
| `app/core` | Service app         | `umaxica.app`      | 5405     |
| `app/docs` | Service docs        | `docs.umaxica.app` | 5406     |
| `app/news` | Service news        | `news.umaxica.app` | 5407     |
| `app/help` | Service help        | `help.umaxica.app` | 5408     |
| `dev/apex` | Apex/static worker  | `umaxica.dev`      | 5501     |

### Edge apex ownership

| Apex          | Edge apex unit | State in this repository |
| ------------- | -------------- | ------------------------ |
| `umaxica.app` | `app/apex`     | reintroduced (ADR 027)   |
| `umaxica.com` | `com/apex`     | reintroduced (ADR 027)   |
| `umaxica.org` | `org/apex`     | reintroduced (ADR 027)   |
| `umaxica.dev` | `dev/apex`     | retained                 |
| `umaxica.net` | `net/apex`     | retained                 |

`{com,org,app}/apex` were retired by `adr/024-retire-app-com-org-apex-units.md`
and reintroduced by `adr/027-reintroduce-app-com-org-apex-units.md`, built on
the current `dev/apex`. `/` answers a 302 to `jp.umaxica.<tld>` (or
`us.` for `?ri=us`); `/about` is the brand page. `{com,org,app}/core` remain at
their regional subdomains.

Reintroducing the units does **not** make them public. Every apex
`wrangler.jsonc` keeps `"routes": []`; the hostnames stay with whatever
Cloudflare object currently owns them (last verified: a Tunnel Public Hostname,
ADR 024) until an operator moves them, per ADR 027.

One deliberate outlier lives outside the workspace list: `all/busy` is a
dependency-free static maintenance Worker (`umaxica-apps-edge-zenith-all-busy`) with a
hand-written `src/index.js` and `public/` — no build step, no package.json, not
part of the pnpm workspace or the script contract.

## Quick Start

```bash
pnpm install

# Git hooks. `.npmrc` sets `ignore-scripts=true`, so the `prepare` script does
# NOT run on install and the hooks are not installed for you.
pnpm exec lefthook install

# Browsers for `pnpm run test:e2e`. CI does not install one.
pnpm exec playwright install chromium

# Run a specific workspace
pnpm --filter <workspace> run dev   # e.g. com/core, app/core
```

## Scripts

The toolchain is plain pnpm scripts backed by standalone Oxfmt, Oxlint, tsc,
Vitest, Hurl and Playwright. The only build tool is Vite, and nothing wraps it:
a script calls `vite build` directly, never a framework CLI on top of it.

Every deployment unit exposes the same script contract, and the root scripts
are thin `pnpm -r` fan-outs over them plus the repository-level files:

```bash
pnpm run format          # each unit's `format`, then oxfmt . at the root
pnpm run format:check    # each unit's `format:check`, then oxfmt --check .
pnpm run lint            # each unit's `lint`, then oxlint at the root
pnpm run lint:types      # the same, with `--type-aware` (needs a whole program)
pnpm run lint:fix        # the only script that rewrites code
pnpm run typecheck       # each unit's `typecheck` (cf-typegen, then tsc --noEmit)
pnpm run test            # each unit's Vitest run, then the root invariant suite
pnpm run test:api        # each unit's Hurl suite
pnpm run test:e2e        # each unit's Playwright run
pnpm run build           # each unit's `vite build` — all twenty, one bundler
pnpm run check           # check:static + test
pnpm run check:static    # format:check + lint + lint:types + check:generated
                         #   + typecheck + knip + check:workers
                         #   + check:architecture + check:deps + check:spelling
pnpm run check:size      # bundle budgets via size-limit (run `build` first;
                         #   deliberately NOT part of check:static)
```

A few checks run once from the root rather than fanning out:
`check:architecture` (dependency-cruiser), `check:deps` (syncpack against the
`pnpm-workspace.yaml` catalog), and `check:spelling` (cspell). `fix:deps` is
local-only. `pnpm run knip` hunts dead code per unit.

`check` deliberately stops short of `test:api` and `test:e2e`: those start
servers, so they are a separate gate rather than part of the one a pre-push
hook can afford. See [Testing](#testing) for what each layer is responsible
for.

Run any of them for a single deployment unit — this is the same command the
root fan-out uses, and it works from the unit's own directory:

```bash
pnpm --dir app/core run check     # or: pnpm --filter <pkg> run check
cd app/core && pnpm run test      # unit owns its vitest config, setup and mocks
```

Each unit carries its own `vitest.config.ts`, `vitest.setup.ts`,
`.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json` and `knip.jsonc`, and
declares every binary its scripts invoke. Nothing in a unit resolves through a
repository-root config, so a unit can be extracted into its own repository
without rewriting its toolchain. `test/deployment-unit-boundaries.test.ts`
enforces this.

Shared dependency versions live in the `catalog:` section of
`pnpm-workspace.yaml`, so twenty units cannot drift onto different versions of
the same tool; `check:deps` fails if a manifest steps outside the catalog. The
workspace file also enforces supply-chain policy: `minimumReleaseAge: 1440`
(strict) holds newly published versions back a day before they can install.

## Development Environment

### Toolchain

| Tool                                                            | Role                                 | Version  |
| --------------------------------------------------------------- | ------------------------------------ | -------- |
| [pnpm](https://pnpm.io/)                                        | Package manager & task orchestration | 12.11.2  |
| [Vite](https://vite.dev/)                                       | Dev server & production build        | 8.2.x    |
| [TanStack Start](https://tanstack.com/start)                    | Framework, the fifteen frames        | 1.168.x  |
| [Hono](https://hono.dev/)                                       | Framework, the two apex Workers      | 4.13.x   |
| [Tailwind CSS](https://tailwindcss.com/)                        | Styling, via `@tailwindcss/vite`     | 4.3.x    |
| [Oxfmt](https://oxc.rs/)                                        | Formatter (`pnpm run format`)        | 0.65.x   |
| [Oxlint](https://oxc.rs/)                                       | Linter (`pnpm run lint`)             | 1.80.x   |
| [TypeScript](https://www.typescriptlang.org/)                   | Type checker (`pnpm run typecheck`)  | 7.0.x    |
| [Vitest](https://vitest.dev/)                                   | Unit tests (`pnpm run test`)         | 4.1.x    |
| [Hurl](https://hurl.dev/)                                       | HTTP tests (`pnpm run test:api`)     | 8.0.x    |
| [Playwright](https://playwright.dev/)                           | Browser E2E (`pnpm run test:e2e`)    | 1.62.x   |
| [Lefthook](https://github.com/evilmartians/lefthook)            | Git hooks                            | 2.1.x    |
| [Wrangler](https://developers.cloudflare.com/workers/wrangler/) | Cloudflare Workers CLI               | 4.127.x+ |

### Node and pnpm versions

`package.json#devEngines` is the single declaration of both:

```jsonc
"devEngines": {
  "runtime":        { "name": "node", "version": "26.13.1", "onFail": "warn" },
  "packageManager": { "name": "pnpm", "version": "12.11.2", "onFail": "download" }
}
```

Three separate things keep that declaration true, and they are worth not
confusing with one another:

- **Declaration** — `devEngines`, replacing the legacy `packageManager` field.
  pnpm records the resolved package-manager version in `pnpm-lock.yaml`, which
  the legacy field alone did not guarantee.
- **Installation** — install pnpm with any version manager; CI installs it with
  [`pnpm/setup`](https://github.com/pnpm/setup), which reads `devEngines`
  directly. Neither uses Corepack. `pnpm/setup` supplies Node as well, so CI
  has no separate `setup-node` step and no floating major version.
- **Enforcement** — pnpm's default `pmOnFail: download` runs the declared
  version if the invoking one differs. `runtime.onFail` is `warn`, deliberately not
  `download`: `download` would have pnpm fetch a second Node.js into
  `node_modules` instead of using the installed one.

Bumping a version means editing `package.json`.

### Development environment

There is no development container or Compose setup; units run directly on your
machine. See the
[development environment overview](docs/development/development-environment-overview.md),
[Git and GitHub access](docs/development/git-and-github-access.md) and
[Credential and secret management](docs/development/credential-and-secret-management.md).

### Cloudflare

The Edge-owned Tunnel connector was started by the removed `scripts/dev-start
--tunnel`; no replacement is defined yet. Its
dedicated connector token belongs in the gitignored root `.env` as
`CLOUDFLARED_TOKEN`; this is not a Cloudflare API token, and it must not be
the value Global uses for the same variable name in its own `.env`. `vpc_services` remains independent and exists only in
the explicit `env.vpc` development environment; production remains
fail-closed.

Start only the deployment unit you are working on; the repository root does
not fan development servers out across workspaces.

```bash
pnpm --dir app/core run dev
```

Global does not share the Edge tunnel. Public
Hostnames on the Edge tunnel remain protected by Cloudflare Access. See
`docs/operations/cloudflare-tunnel-development.md` and
`adr/014-edge-owned-development-tunnel.md`.

To reach a local Rails from local Node development, export
`EDGE_LOCAL_RAILS_ENABLED` in your shell. Access credentials are reserved for the independent `scripts/check-tunnel`
path.

Connectivity diagnostics are first-class root scripts:
`pnpm run check:connectivity` runs the whole suite, and
`check:config` / `check:vpc` / `check:local` / `check:preview` /
`check:host` / `check:tunnel:edge` / `check:tunnel:apex` / `check:links`
run each probe individually (all via
`tools/verify-edge-connectivity.mjs`). `pnpm run login` wraps
`scripts/wrangler-login` (`login:device` for the device flow).

The authoritative topology and security documentation begins at
[`docs/development/development-environment-overview.md`](docs/development/development-environment-overview.md).

## Testing

Three tools, split by **responsibility, not by capability**. Each can
technically do the others' job; none may.

| Layer           | Tool       | Lives in       | Answers                                      |
| --------------- | ---------- | -------------- | -------------------------------------------- |
| `pnpm test`     | Vitest     | `<unit>/test/` | did the internal logic break?                |
| `pnpm test:api` | Hurl       | `<unit>/api/`  | did the HTTP contract break?                 |
| `pnpm test:e2e` | Playwright | `<unit>/e2e/`  | did the user's path through a browser break? |

The rule that decides where something goes is **what the assertion is about**,
not what the tool can reach:

- If the assertion is on a **response** — status, headers, body, cookies,
  redirects — it belongs in a `.hurl` file and runs against a real server. It
  must not import from `src/` or call `app.request()`.
- If the assertion is on **something no HTTP client can produce** — a route
  that throws, an injected `RATE_LIMITER`, a Workers binding, a `console`
  line — it stays in Vitest. There `app.request()` is allowed only as the
  driver and the assertion is elsewhere; every such case says so in a comment.
- If the assertion needs a **real engine** — rendering, the accessibility
  tree, service-worker activation, offline navigation — it belongs in
  Playwright. Status codes and `Content-Type` never belong in a `.spec.ts`.

Duplication across layers is allowed only when the layers have different
failure modes. `POST /sign/in → Set-Cookie → GET /me` is a Hurl test, the JWT
parser behind it is a Vitest test, and the login screen is a Playwright test;
the same `GET /health → 200` in all three is not.

Each unit's `api/README.md` states this contract locally and names the Vitest
file each `.hurl` file replaced. All twenty units implement the same contract,
including `dev/apex`; none is exempt.

Root-level `vitest run --dir test` runs only `test/` — the repository
invariants (package manager, deployment-unit boundaries, connectivity
contracts). There is no root Vitest config. A unit's tests live in
`<unit>/test/` and run via `pnpm --dir <unit> run test`.

### Running them

```bash
pnpm run test                              # every unit, then the root invariants
pnpm --dir app/core run test               # one unit
pnpm exec vitest run path/to/file.test.ts  # one file
pnpm exec vitest run -t "test name"        # one test

pnpm --dir app/core run test:api           # starts a server, runs Hurl, stops it
EDGE_API_BASE=https://preview.example ...  # ...or point it at a deployment
pnpm --dir app/core run test:e2e           # Playwright, with its own webServer
```

`test:api` needs no running server: each unit's `api/run.mjs` starts one,
waits for it, and stops it — and reuses one that is already listening, so a
unit's `pnpm run dev` in another terminal keeps working. Setting
`EDGE_API_BASE` targets an existing deployment and spawns nothing.

**Vitest** runs with the `happy-dom` environment and globals enabled, from
each unit's own `vitest.config.ts` and `vitest.setup.ts`
(`@testing-library/jest-dom`, `@testing-library/react`). Import test utilities
from `vitest` directly, never through a wrapper.

Two caveats worth knowing before a first run:

- **Playwright browsers are not installed** by the image or by CI. Run
  `pnpm exec playwright install chromium` once before `test:e2e`.
- **CI deliberately skips `test:e2e`** for the same browser reason — do not
  "fix" that. CI does run `test:api` for all twenty units.

## TypeScript

Strict mode is enabled across the monorepo. Key compiler options:
`noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
Module resolution is `Bundler`. TypeScript 7 (`tsc` is the native Go compiler)
comes from the catalog; every unit declares it explicitly rather than leaning
on root hoisting.

Generated files follow two opposite rules:

- `cloudflare-env.d.ts` (frames) and `worker-configuration.d.ts` (apex) come
  from `wrangler types` and are **gitignored — never commit them**. Frames run
  `cf-typegen` inside `typecheck`; apex workers compile without the file.
- `src/routeTree.gen.ts` **IS committed** in every frame (regenerated by the
  TanStack Router plugin on `vite dev`/`vite build`; excluded from Oxfmt,
  Oxlint, and coverage). Rationale: `adr/013-frames-tanstack-start.md`.

> Do not modify the configurations for Oxlint, Oxfmt, TypeScript, Vitest, Hurl
> or Playwright without explicit user permission.

## Production Environment

| Platform                                              | Workspaces                                                                           | Domains                                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| [Cloudflare Workers](https://workers.cloudflare.com/) | all twenty — `{app,com,org}/{apex,core,docs,help,info,news}`, `net/apex`, `dev/apex` | `umaxica.app`, `umaxica.com`, `umaxica.org` and their subdomains; `umaxica.net`, `umaxica.dev` |

There is no second platform. `dev/apex` moved from Vercel to Workers and
`dev/acme` was deleted (`adr/012-apex-vite-build-and-static-assets.md`), so
every deployable unit in this repository is a Cloudflare Worker built by Vite.
`vite build` produces the deployed Worker bundle and hashed assets — it builds
for production, not just dev; production starts no Node process and no server.

### Deployment

```bash
pnpm --filter <workspace> run deploy           # direct deploy
pnpm --filter <workspace> run deploy:upload    # versioned: upload, then promote
pnpm --filter <workspace> run deploy:promote
```

Root-level shortcuts exist for the docs workspaces
(`deploy:{app,com,org}-docs:upload`) plus `deploy:edge:preview` for the
preview environment via `scripts/deploy-edge-preview`.

Notes:

- Do not point Cloudflare at the removed `post` workspace. If Wrangler reports
  that CI expected a `*-post` Worker while the workspace config uses `*-docs`,
  the Cloudflare Workers Build is still connected to the removed `post`
  Worker — reconnect or recreate that build for the matching docs Worker
  before deploying.
- `npm --dir` is not a valid flag — but neither is reaching for npm here. pnpm
  is the only package manager this repository supports, `pnpm-lock.yaml` is
  the only lockfile it tracks, and `test/package-manager-invariants.test.ts`
  fails the build if another one appears. Use
  `pnpm --dir app/docs run deploy:upload`. If a platform genuinely cannot run
  pnpm, that is a platform decision to make deliberately, not a flag to swap.
- **Cloudflare Workers Builds must call a repo script, never `wrangler`
  directly.** The build environment exports `CLOUDFLARE_ENV=production`, and
  wrangler reads it as `--env=production`. The top level of every
  `wrangler.jsonc` here _is_ production and there is deliberately no
  `env.production`, so a deploy command of
  `pnpm --dir org/core exec wrangler versions upload` fails with
  `No environment found in configuration with name "production"`. A raw
  `wrangler versions upload` is wrong for a second reason too: `vite build`
  writes the deployable config to `dist/server/wrangler.json` and points
  `.wrangler/deploy/config.json` at it, so wrangler only uploads the built
  Worker and its hashed assets if the build ran first. Passing
  `--config wrangler.jsonc` bypasses that redirect and uploads the INPUT
  config, whose `main` is the unbundled source. Configure the Workers Builds
  commands as:

  ```text
  Build command:   pnpm --dir org/core run build
  Deploy command:  pnpm --dir org/core run upload:ci
  ```

  `upload:ci` is `pnpm run build && CLOUDFLARE_ENV= wrangler versions upload` —
  it builds, blanks the injected variable and uploads the output the build
  step just produced. All twenty deployable workspaces define it, and since
  every one of them builds with Vite the definition is identical in each. Keep
  it in place when adding a workspace, and substitute the workspace path in
  both commands above. Watch the build configuration's root directory too — a
  one-letter typo there has broken every build on a branch before.

### Zenith GitHub continuous deployment

Each apex unit `<tld>/apex` (`app`, `com`, `org`, `net`, `dev`) deploys to the
Cloudflare Worker `umaxica-apps-edge-zenith-<tld>`, set by `name` in
`<tld>/apex/wrangler.jsonc`. Workspace package names keep their `-apex` suffix;
package identity is independent of Worker identity.

Every Worker has two Workers Builds triggers on `seahal/umaxica-apps-edge-zenith`:

| Setting        | Production                            | Preview                               |
| -------------- | ------------------------------------- | ------------------------------------- |
| Branches       | `main`                                | every branch except `main`            |
| Root directory | `/` (repository root)                 | `/` (repository root)                 |
| Build command  | `pnpm --dir <tld>/apex run build`     | `pnpm --dir <tld>/apex run build`     |
| Deploy command | `pnpm --dir <tld>/apex run deploy:ci` | `pnpm --dir <tld>/apex run upload:ci` |
| Path includes  | `<tld>/apex/*`, `pnpm-lock.yaml`      | `<tld>/apex/*`, `pnpm-lock.yaml`      |

`deploy:ci` builds and deploys the generated Vite Worker bundle.
`upload:ci` builds and uploads a version without promoting it to production.
Both clear `CLOUDFLARE_ENV` before Wrangler runs. Keep the repository root as
the build root so dependency installation sees `pnpm-workspace.yaml` and
`pnpm-lock.yaml`. Never put a token in a command or commit one to this repository.

Workers Builds runs independently of GitHub Actions; a push to `main` deploys
without waiting for the CI workflow to pass.

See [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

### Environment Variables

Cloudflare workspaces use `wrangler.jsonc` (`vars` + environments).

For local development, the workspace URL convention is:

```text
JIT_{COM,ORG,APP}_{CORE,DOCS,NEWS,INFO,HELP}_URL
```

Map those names to the local dev ports for each workspace.
Use the same naming pattern in other workspaces when you need a self URL or a
cross-workspace link target.

## Surface Architecture

Core workspaces run TanStack Start on Cloudflare Workers. They own RP/BFF
behavior, authenticated UI, React Aria surfaces, logged-in state, and account,
organization, and avatar operations.

Public information workspaces (`docs`, `news`, `info`, and `help`) run the
same stack. They are limited to public content and read-only content APIs.
Every HTML route is server-rendered per request — there is no prerendering and
no image optimization layer, because the security headers and the rate limiter
in each frame's `src/server.ts` only apply to requests the Worker actually
sees.

Rails Core/Base remains the source of truth for policy, mutation, authority,
and content JSON APIs. Public information surfaces may consume only public,
read-only Rails content APIs through the Cloudflare Workers private
connectivity boundary. They must not receive Acme refresh tokens, user-scoped
secrets, or authenticated Core session material.

Cross-cutting contracts, enforced by lint rules and repository tests rather
than convention:

- **Logging** — `no-console` is an error in every unit. The sanctioned emitters
  are `*/apex/src/structured-logger.ts` (`@hono/structured-logger`), the local
  `*/{core,docs,help,info,news}/src/lib/request-log.ts` copies for TanStack
  request completion, and `*/core/src/lib/rails-dispatch-log.ts` for the Rails
  hop. All emit one JSON line collected by `observability.logs.enabled`; their
  fields are closed and exclude free text, credentials, query, body and
  exception details.
- **Cookies** — browser code touches cookies only via the Cookie Store API
  (`cookieStore`); server side stays on `hono/cookie` and Rails.
  `*/core/src/worker.ts` strips every `Set-Cookie` from application responses,
  so Rails is the only preference-cookie writer; Rails-owned passthrough keeps
  Rails cookies (ADR 007). `docs/development/browser-cookie-access.md` is
  normative.
- **Styling** — Tailwind CSS v4 is the only styling layer: no CSS Modules, no
  CSS-in-JS, no `tailwind.config.*`, no static `style=`. Each unit owns its
  own stylesheet and `@theme`; the engine runs via `@tailwindcss/vite` with no
  PostCSS pipeline. `docs/design/ui-shell-contract.md` §3a is normative.

Design decisions live in `adr/` (fourteen records to date) and the deeper
documentation under `docs/`.

## Review Checklist for Agents

- [ ] Run `pnpm install` after pulling remote changes and before getting
      started.
- [ ] Run `pnpm run check` before finishing any change — `check:static`
      (format, lint, types, generated files, knip, workers, architecture,
      deps, spelling), then `test`.
- [ ] Run `pnpm run build && pnpm run check:size` if the change reaches a
      browser bundle.
- [ ] Run `pnpm run test:api` when you touched anything a client can observe:
      a route, a header, a redirect, a status, a rendered document.

## Notes

- Secrets must stay in Rails credentials; do not commit plaintext secrets.
- WebAuthn origins are controlled by `TRUSTED_ORIGINS`.
- Public availability of this repository is not guaranteed permanently.
