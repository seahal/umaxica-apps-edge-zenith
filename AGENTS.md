# Edge Zenith

Zenith owns five standalone Hono Workers in `{app,com,org,net,dev}/apex`. Each apex is an
independent deployment. Keep package imports and configuration local to the owning apex.

## Toolchain and verification

- Run pnpm from the workspace root. Use the Node and pnpm versions pinned in `package.json`,
  install with `pnpm install`, and keep `pnpm-lock.yaml` as the sole lockfile.
- For a unit, use `pnpm --dir <unit> run <script>`. Root `pnpm run check` runs static checks and
  unit tests. Use `pnpm run format:check` and `pnpm run lint:check` for read-only checks.
  `pnpm run typecheck` checks TypeScript. See root `package.json` for architecture, dependency,
  spelling and Worker checks.
- Put internal logic and injected-binding assertions in the unit's Vitest suite under `test/`.
  Use Hurl in `api/` against a real server for status, headers, cookies, redirects and bodies
  (`pnpm run test:api`). Use Playwright in `e2e/` for rendering and accessibility
  (`pnpm run test:e2e`).
- Run `pnpm run build` for production bundles, then `pnpm run check:size` to verify size budgets.

## Deployment and implementation

- Keep Worker names, routes, bindings, rate-limit namespaces, secrets and Wrangler environments
  stable during maintenance. Vite builds the bundle and production runs on Cloudflare Workers.
- Each unit owns its tool configuration. Keep root configuration scoped to repository files.
  Before introducing a suppression, read `docs/development/static-analysis-and-hygiene.md`.
- Use the Cookie Store API for browser cookies. Use Tailwind CSS v4 with a stylesheet and theme
  owned by each unit. Keep module initialization side-effect-light and have callers wire I/O
  and mutation explicitly.
- Use Vite Plus (`vp env`) for the pinned tools and direnv for shell configuration.
  Server-side cookies use Hono helpers. Use the owning apex's structured logger instead of console.
- Remote Wrangler commands, deploys and Cloudflare changes require explicit authorization.
  Keep environment values and secrets out of output. Leave Wrangler-generated types untracked.

## Evidence

When retaining a check, record the actual command, result and useful identifiers in flat
`evidence/YYYY-MM-DD-<topic>.md` with a lowercase hyphenated topic. Summarize large output.
For a blocked check, record what was observed and why it stopped.
