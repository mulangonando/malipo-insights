# Deploying Malipo Insights (KG endpoint + dashboard)

This is the one-stop guide to stand the service up on a server for the team. It
brings up three containers with a single `docker compose` command:

| Container | What it is | Port |
|---|---|---|
| `db` | MariaDB 10.4, seeded with sample invoice data on first boot | internal only |
| `ontop` | Ontop **SPARQL endpoint** (virtual KG over the DB) + query UI | **8080** |
| `dashboard` | React + Cytoscape **KG dashboard**, served by nginx | **8088** |

The dashboard is a static app that queries the SPARQL endpoint **from each
viewer's browser** — so both ports must be reachable by the team, not just by the
server. (For the full Oracle Cloud VM walkthrough — account, VM shape, SSH — see
[`../docs/implementation-runbook.md`](../docs/implementation-runbook.md) Phase 1.)

---

## Prerequisites

- A Linux host (cloud VM) with **Docker Engine + Compose v2**.
- **Outbound internet at build time** — the build pulls base images and the MariaDB
  JDBC driver.
- Ability to open inbound TCP **8080** and **8088** to the team.

## Deploy — the whole stack

```bash
git clone <your-repo-url> malipo
cd malipo/deploy/ontop

cp ontop.properties.example ontop.properties   # bundled DB — no edits needed
cp .env.example .env                           # leave values as-is (see note below)

docker compose up -d --build
```

What `--build` does: builds the Ontop image **with the JDBC driver baked in** (no
manual jar download), and builds the dashboard (Vite → nginx). First boot seeds the
database. Give Ontop ~30–60 s to start its JVM.

> **Why the two `cp` lines are required:** `ontop.properties` and `.env` are
> gitignored (they can hold secrets), so they do **not** arrive via `git clone`.
> Copy them from the `.example` files. For the bundled self-contained DB, no edits
> are needed.

## Open the ports (two layers on a cloud VM — both required)

**(a) Cloud security list / firewall** — add ingress rules for TCP **8080** and
**8088** (source `0.0.0.0/0`, or restrict to the team's IP range).

**(b) The instance's own firewall** — Oracle Ubuntu images block everything by default:
```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 8080 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 8088 -j ACCEPT
sudo netfilter-persistent save    # persist across reboot
```

## Verify

```bash
./smoke-test.sh http://localhost:8080/sparql     # expect 4 seed rows
```
Then from a browser:
- **http://<PUBLIC_IP>:8080** — Ontop SPARQL UI.
- **http://<PUBLIC_IP>:8088** — the KG dashboard: a force-directed graph (receipts,
  line items, clusters) plus spend/price/trend charts.

**Done when** the dashboard shows the graph and charts populated from live data.

---

## How the dashboard finds the endpoint (important)

The browser queries SPARQL, so the endpoint URL must be reachable from each
teammate's machine — **not** `localhost`. The app handles this automatically:

- **Default (recommended): leave `DASHBOARD_SPARQL_ENDPOINT` blank in `.env`.** The
  dashboard auto-detects the endpoint as `http://<the-host-you-opened-the-page-on>:8080/sparql`.
  So opening `http://<PUBLIC_IP>:8088` "just works" with no edit.
- **Override only if Ontop runs on a different host/port** than the dashboard — then
  set `DASHBOARD_SPARQL_ENDPOINT=http://<ontop-host>:8080/sparql` in `.env` and
  `docker compose up -d dashboard` to recreate the container.

## Must stay plain HTTP (the mixed-content trap)

If you serve the dashboard over **HTTPS** but Ontop over **HTTP**, browsers block the
SPARQL call as *mixed content* and the dashboard shows blank. Options:
- Keep both on plain HTTP (`http://IP:8088` → `http://IP:8080`), **or**
- Put Ontop behind HTTPS too (a reverse proxy terminating TLS for both).

---

## Day-2 operations

```bash
# Update to the latest code
git pull && docker compose up -d --build

# Logs
docker compose logs -f ontop        # or: dashboard, db

# Restart (containers already restart on reboot — restart: unless-stopped)
docker compose restart

# Stop everything (keeps the DB volume)
docker compose down

# Stop AND wipe the database (re-seeds on next up)
docker compose down -v
```

## Using the real production DB instead of the bundled one

Edit `ontop.properties` and point the `jdbc.*` values at the production MariaDB. The
schema (`Clusters`, `ClusterItems`, `Checkouts`) is identical to the bundled one, so
nothing else changes. You can then remove the `db` service from the compose file if
you no longer want the bundled database.

## Low-memory host (e.g. 1 GB VM)

- Add swap and use the memory overlay: see
  [`../docs/implementation-runbook.md`](../docs/implementation-runbook.md) §1.2b, then
  `docker compose -f docker-compose.yml -f docker-compose.micro.yml up -d --build`.
- The Vite build is memory-heavy and may OOM on a 1 GB host. If so, build the
  dashboard elsewhere (your laptop or a bigger box) or add swap before `--build`.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Dashboard loads, but **graph & charts are empty** | The browser can't reach the SPARQL endpoint. Check port **8080** is open to the team; check you're not on HTTPS→HTTP (mixed content); confirm `curl http://<IP>:8080/sparql` works from your machine. |
| **Ontop exits / unhealthy** at startup | MariaDB isn't healthy yet. `docker compose logs db`. Ontop retries once the DB passes its healthcheck. |
| **`smoke-test` returns empty bindings** | Endpoint up but no seed rows. `docker compose down -v && docker compose up -d --build` to re-run the seed SQL. |
| **Build fails pulling images / `docker-credential-*` not found** | Build host has no outbound internet, or a local Docker-Desktop credential-helper issue (local Macs only — not a Linux VM concern). |
| **Port 8080 or 8088 already in use** | Change `ONTOP_PORT` / `DASHBOARD_PORT` in `.env`. |
