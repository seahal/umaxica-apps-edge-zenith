# Cloudflare Tunnel development

This repository owns one Cloudflare Tunnel and its connector ([ADR 014](../../adr/014-edge-owned-development-tunnel.md)).
The connector is the only service in `compose.yaml` ([ADR 032](../../adr/032-tunnel-only-compose.md));
the workers run on the host with `vp dev`.

## Start and stop

1. Put this repository's tunnel token in the git-ignored `.envrc.credential` as
   `export CLOUDFLARED_TOKEN=...`, then run `direnv allow`. Never reuse another repository's
   token, and never print or commit the value.
2. Start the workers you need with `vp dev` (each package's `dev` script).
3. Start the connector:

   ```bash
   podman compose --profile tunnel up -d cloudflare-tunnel
   ```

4. Stop it when you no longer need public access:

   ```bash
   podman compose --profile tunnel stop cloudflare-tunnel
   ```

A bare `podman compose up` starts nothing. A missing or wrong token makes the connector exit after
three restarts; it never joins another repository's tunnel.

## Routing

The tunnel's ingress is managed remotely in Cloudflare. Each public hostname points at
`http://edge-zenith:<port>`; inside the connector, `edge-zenith` resolves to the host's `127.0.0.1`
through pasta. Worker ports: app 5401, com 5101, org 5301, net 5201, dev 5501. Cloudflare passes the public hostname as the Host header, which
each worker's Vite `server.allowedHosts` accepts.

Every public hostname must require Cloudflare Access, with no bypass path. Ingress, DNS and Access
policies are external state; changing them needs owner action in Cloudflare, not a change here.

See [Cloudflare Access](cloudflare-access.md) and [ADR 008](../../adr/008-edge-development-tunnel-exposure.md).
