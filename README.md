# MockFlow API

**Instant JSON / GraphQL mock servers** — paste a payload, get a live REST collection and a GraphQL endpoint with latency simulation, error injection, schema inference, and shareable URLs.

![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Stack](https://img.shields.io/badge/stack-Express%20%7C%20React%20%7C%20MongoDB-informational)

## Features

- **JSON → live API** — infer nested object/array schemas and publish `/mock/:slug`
- **REST CRUD** — filter (`?role=admin`), search (`?q=`), sort, pagination
- **GraphQL** — endpoint at `/mock/:slug/graphql` generated from the same sample
- **Network chaos** — per-endpoint delay (ms), error rate (%), timeout rate (%)
- **Response scenarios** — switch canned bodies with `X-MockFlow-Scenario` / `?__scenario=`
- **Bearer auth gate** — optional token required on mock traffic
- **Schema validation** — reject invalid write payloads against inferred types
- **Seed / clone / export** — synthetic data, duplicate mocks, OpenAPI+MSW pack
- **Client snippets** — fetch, axios, React Query, curl, GraphQL, MSW
- **Custom response headers** — per-mock header injection
- **Disk persistence** — `MEMORY_PERSIST` keeps memory-store mocks in `server/data/mocks.json`
- **JSON file import** — load sample payloads from `.json` on Create
- **One-off overrides** — `X-MockFlow-Delay` / `X-MockFlow-Status` per request
- **Log replay** — re-run a captured request from the UI
- **OpenAPI sketch** — derived from inferred types
- **Request telemetry** — recent hit log with scenario / delay / failure flags
- **Dual store** — MongoDB for persistence, or in-memory for demos/CI
- **Rate limiting** — separate budgets for management API vs public mocks

## Quick start

### Prerequisites

- Node.js 18+
- Optional: Docker (MongoDB) if you want persistent storage

### 1. Install

```bash
cd mockflow-api
npm install
cp server/.env.example server/.env
```

The default `.env` uses **in-memory store** so you can run without MongoDB:

```env
USE_MEMORY_STORE=true
PORT=4000
CORS_ORIGIN=http://localhost:5173
PUBLIC_BASE_URL=http://localhost:4000
```

### 2. Run (dev)

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| UI | http://localhost:5173 |
| API | http://localhost:4000 |
| Health | http://localhost:4000/health |

Open the UI → **Create** → publish JSON → copy the REST / GraphQL URLs.

### 3. Run with MongoDB

```bash
# start only the database
docker compose up -d mongo

# in server/.env
USE_MEMORY_STORE=false
MONGODB_URI=mongodb://127.0.0.1:27017/mockflow

npm run dev
```

### 4. Production-ish Docker stack

```bash
docker compose up --build
```

API on `:4000` (serves built client when present).

## How to test

### Unit + integration (Vitest)

```bash
# schema inference + mock data engine
npm run test

# full HTTP e2e (supertest, memory store)
npm run test:e2e
```

### Manual curl smoke test

```bash
# create (one-liner)
curl -s http://localhost:4000/api/mocks \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Users",
    "sampleData": [{"id":"1","email":"ada@test.com","role":"admin"}],
    "latency": {"delayMs": 50, "errorRate": 0, "timeoutRate": 0}
  }' | jq

# or wrap an example file as sampleData
curl -s http://localhost:4000/api/mocks \
  -H 'Content-Type: application/json' \
  -d "$(jq -n --argjson sampleData "$(cat examples/users.json)" '{name:"Users",sampleData:$sampleData}')" | jq
```

Use the returned `slug`:

```bash
SLUG=users-xxxxxxxxx   # from create response

curl -s "http://localhost:4000/mock/$SLUG"
curl -s "http://localhost:4000/mock/$SLUG/1"
curl -s "http://localhost:4000/mock/$SLUG?q=admin"

curl -s "http://localhost:4000/mock/$SLUG/graphql" \
  -H 'Content-Type: application/json' \
  -d '{"query":"query { items { id email role } meta { resourceName } }"}'
```

### Chaos check

Create a mock with `"errorRate": 100` and confirm `GET /mock/:slug` returns HTTP 500 with `"mock": true`.

## Project layout

```
mockflow-api/
├── client/                 # React + Vite + Tailwind dashboard
├── server/                 # Express + graphql-js schema + store
├── docs/API.md             # HTTP reference
├── docs/ARCHITECTURE.md    # Design notes
├── examples/               # Sample JSON payloads
├── docker-compose.yml
└── README.md
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | API + UI concurrently |
| `npm run dev:server` | API only (`tsx watch`) |
| `npm run dev:client` | Vite UI only |
| `npm run build` | Compile server + client |
| `npm start` | Run compiled server |
| `npm test` | Unit tests |
| `npm run test:e2e` | HTTP e2e tests |
| `npm run docker:up` | Compose up |

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `USE_MEMORY_STORE` | `true` (in `.env.example`) | `true` skips Mongo for local demos |
| `MEMORY_PERSIST` | `true` | Persist memory-store mocks to `server/data/mocks.json` |
| `MANAGEMENT_API_KEY` | _(empty)_ | When set, require `X-MockFlow-Key` on `/api/mocks*` |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/mockflow` | Used when memory store off |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed |
| `RATE_LIMIT_MAX` | `120` | Management API / minute |
| `MOCK_RATE_LIMIT_MAX` | `300` | Public mock traffic / minute |
| `PUBLIC_BASE_URL` | `http://localhost:4000` | Used in share URLs |

## REST cheat sheet

```
GET    /mock/:slug              list / document
POST   /mock/:slug              create item (collections)
GET    /mock/:slug/:id          get by id
PATCH  /mock/:slug/:id          partial update
PUT    /mock/:slug/:id          replace
DELETE /mock/:slug/:id          remove
POST   /mock/:slug/graphql      GraphQL
```

More detail: [docs/FEATURES.md](./docs/FEATURES.md) · [docs/API.md](./docs/API.md) · [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

## Creator

Built by **[Anik Paul](https://anik-async.vercel.app/)** — Full-Stack Software Developer.

- Portfolio: https://anik-async.vercel.app/
- GitHub: https://github.com/anik-paul-dev
- LinkedIn: https://www.linkedin.com/in/anik-paul-dev26
- In-app page: http://localhost:5173/creator

## License

MIT
