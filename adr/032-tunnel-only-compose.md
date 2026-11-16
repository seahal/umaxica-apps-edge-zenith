# ADR 032: Run the Tunnel connector from a tunnel-only Compose file

Status: Accepted (2026-11-17). Amends [ADR 028](028-remove-development-container-and-compose.md)
for the Tunnel connector only; resolves its "replacement undecided" note.

## Context

ADR 028 removed the development container and Podman Compose, and left no way to run this
repository's Cloudflare Tunnel connector. The workers now run on the host with `vp dev`. Several
people and agents change files on the same machine, so each repository must keep its own tunnel,
token and routes ([ADR 014](014-edge-owned-development-tunnel.md)): a shared tunnel or shared
ingress file would let one repository's change break or take over another's. The Cosmos
repositories already run their connectors this way.

## Decision

- `compose.yaml` contains one service, `cloudflare-tunnel`, behind `profiles: [tunnel]`. It is
  started only with `podman compose --profile tunnel up -d cloudflare-tunnel`. The workers and
  every other development process stay on the host; this is not a return of the development
  container.
- The token is `CLOUDFLARED_TOKEN` in the git-ignored `.envrc.credential`, loaded by direnv. There
  is no fallback variable.
- The connector reaches the host through pasta (`--map-host-loopback 169.254.1.3`), and
  `extra_hosts` maps the connector name `edge-<repository>` to that address, so the remotely
  managed ingress keeps its `http://edge-<repository>:<port>` origins.
- Every public hostname stays behind Cloudflare Access ([ADR 008](008-edge-development-tunnel-exposure.md)). Ingress, DNS and Access remain external state that this repository does not manage.

## Consequences

One Compose file returns, limited to the connector. Starting the tunnel needs `podman` and a token
in `.envrc.credential`; a missing token leaves only this repository's tunnel down.
