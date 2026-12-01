# MockFlow HTTP API

Base URL (local): `http://localhost:4000`

## Health

```http
GET /health
```

Returns store mode (`memory` | `mongodb`), `memoryPersist` flag, and timestamp.

## Management API

All management routes are rate-limited (`RATE_LIMIT_MAX` / window).

### Create mock

```http
POST /api/mocks
Content-Type: application/json
```

```json
{
  "name": "Users",
  "description": "Demo users",
  "sampleData": [{ "id": "1", "email": "a@test.com" }],
  "latency": { "delayMs": 100, "errorRate": 5, "timeoutRate": 1 },
  "methods": ["GET", "POST", "PUT", "PATCH", "DELETE"],
  "tags": ["demo"],
  "isPublic": true
}
```

Response includes `urls.rest`, `urls.graphql`, and `urls.openapi`.

### List mocks

```http
GET /api/mocks
```

### Get mock by id / slug

```http
GET /api/mocks/:id
GET /api/mocks/by-slug/:slug
GET /api/mocks/by-slug/:slug/openapi
GET /api/mocks/by-slug/:slug/export
GET /api/mocks/by-slug/:slug/snippets
```

### Clone / seed / token

```http
POST /api/mocks/:id/clone
POST /api/mocks/:id/seed
Content-Type: application/json

{ "count": 5 }

POST /api/mocks/:id/token
Content-Type: application/json

{ "enable": true }
```

### Update mock

```http
PATCH /api/mocks/:id
```

Partial updates supported for `name`, `description`, `sampleData`, `latency`, `methods`, `tags`,
`isPublic`, `accessToken`, `validateRequests`, `responseHeaders`, `scenarios`, `defaultScenario`.

### Delete mock

```http
DELETE /api/mocks/:id
```

### Request logs

```http
GET /api/mocks/:id/logs?limit=50
```

## Public mock REST surface

```http
GET    /mock/:slug
POST   /mock/:slug
PUT    /mock/:slug
PATCH  /mock/:slug
DELETE /mock/:slug

GET    /mock/:slug/:id
PUT    /mock/:slug/:id
PATCH  /mock/:slug/:id
DELETE /mock/:slug/:id
```

### Collection query params

| Param | Description |
| --- | --- |
| `q` | Full-text search across serialized row JSON |
| `page` / `limit` | Pagination (returns `{ data, meta }`) |
| `_sort` / `_order` | Sort field + `asc` \| `desc` |
| any field | Exact match filter (`?role=admin`) |

## Public GraphQL

```http
POST /mock/:slug/graphql
Content-Type: application/json
```

```json
{
  "query": "query { items { id email } meta { resourceName } }"
}
```

Common operations:

- `items` / `item(id)` for collections
- `data` for single-document mocks
- `createItem` / `updateItem` / `deleteItem` / `replaceData` mutations

## Latency middleware

Per-mock config:

- `delayMs` — sleep before responding (0–30000)
- `errorRate` — probability of `500` with `{ mock: true }`
- `timeoutRate` — probability of `504`

Rates are percentages (0–100). Timeout is evaluated before error on the same random roll.

### Per-request header overrides

| Header | Effect |
| --- | --- |
| `X-MockFlow-Scenario` | Named canned response (`empty`, `unauthorized`, `not_found`, …) |
| `X-MockFlow-Delay` | One-off delay in ms (overrides saved latency for this request) |
| `X-MockFlow-Status` | Force HTTP status; body still comes from CRUD (skips random chaos) |
| `Authorization: Bearer <token>` | Required when the mock has an auth gate enabled |

Query alias for scenarios: `?__scenario=empty`.

See also [FEATURES.md](./FEATURES.md) for the full product feature list.
