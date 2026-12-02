# Hookway

A webhook gateway built with **Laravel for Rust** (Axum + Tokio under the hood): receive a payload once, deliver it to every active endpoint with signed, retried, replayable deliveries.

```
POST /api/ingest/{token} ──► event ──► delivery per endpoint ──► queued job ──► signed POST to endpoint
                                                                        │
                                                        retries with backoff, replay from the UI
```

## What's inside

| Piece | Detail |
| --- | --- |
| Ingest | `POST /api/ingest/{token}` accepts any JSON, fans out one delivery per active endpoint, answers `202` |
| Signing | Each delivery carries `X-Hookway-Signature: sha256=<HMAC-SHA256(secret, body)>` plus event/delivery/attempt IDs |
| Retries | Queue job with `tries = 5` and backoff `5s → 30s → 2m → 10m`; terminal failures land in `failed` with status `failed` |
| Replay | `POST /api/deliveries/{id}/replay` resets a delivery and requeues it |
| Dashboard | Inertia + React page at `/` showing endpoints, recent deliveries, and raw event payloads |
| Storage | PostgreSQL: `endpoints`, `events`, `deliveries` (+ framework tables) |

## API

```bash
# Create an endpoint (returns its signing secret once)
curl -X POST localhost:8000/api/endpoints \
  -H 'content-type: application/json' \
  -d '{"name":"Orders","url":"https://example.com/hooks/orders"}'

# Send a payload (INGEST_TOKEN from .env)
curl -X POST localhost:8000/api/ingest/$INGEST_TOKEN \
  -H 'content-type: application/json' \
  -d '{"order":{"id":42}}'

# Inspect / replay
curl localhost:8000/api/events
curl localhost:8000/api/events/1
curl -X POST localhost:8000/api/deliveries/1/replay
```

## Development

```bash
npm install
npm run dev        # server + queue worker + Vite together
```

Other commands: `cargo run -- migrate`, `cargo run -- queue:work`, `cargo test`, `npm run types:check`.

A signature-verifying test receiver lives in `scripts/receiver.py`:

```bash
RECEIVER_SECRET=<endpoint secret> python3 scripts/receiver.py 9999
```

## Tests

`cargo test` covers ingest auth (404 on bad token), fan-out counting, endpoint validation, replay, and the HMAC-SHA256 signature vector.

## Layout

```
src/app.rs                  application builder (migrations, routing, middleware)
src/routes/{web,api}.rs     route tables
src/http/handlers/          ingest, endpoints, events, deliveries, dashboard
src/jobs/deliver_webhook.rs queued delivery job + sign_payload
src/models/                 Endpoint, Event, Delivery (+ skeleton User)
database/migrations/        schema (framework-embedded, rebuilt on change)
resources/js/pages/         Inertia pages (Dashboard.tsx)
```

Built on the `laravel/rust` skeleton (beta, 0.x). MIT.
