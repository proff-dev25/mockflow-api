# MockFlow HTTP API

Base URL (local): `http://localhost:4000`

## Health

```http
GET /health
```

Returns store mode (`memory` | `mongodb`), `memoryPersist` flag, and timestamp.

## Management API

All management routes are rate-limited (`RATE_LIMIT_MAX` / window).

### Management API key

When `MANAGEMENT_API_KEY` is set in the environment, every `/api/mocks*` call must include:

```http
X-MockFlow-Key: <MANAGEMENT_API_KEY>
```

or

```http
Authorization: Bearer <MANAGEMENT_API_KEY>
```

Missing/invalid key → `401`. Leave the env var empty for open local demos.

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
  "isPublic": true,
  "validateRequests": false,
  "rateLimitMax": null,
  "customRoutes": [],
  "scriptRules": []
}
```

Response includes `urls.rest`, `urls.graphql`, and `urls.openapi`.

### Import from OpenAPI

```http
POST /api/mocks/from-openapi
Content-Type: application/json
```

```json
{
  "name": "Optional override name",
  "openapi": { "openapi": "3.0.0", "info": { "title": "Demo" }, "paths": {} }
}
```

Array / collection examples become **live** multi-resource mocks (`/mock/:slug/r/:name`) with
`mode: "resource"` custom routes. Operations without usable array samples stay as **static stubs**.
Response `meta` reports `liveRoutes`, `staticRoutes`, and `resources`.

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

{ "count": 5, "resource": "users" }

POST /api/mocks/:id/token
Content-Type: application/json

{ "enable": true }
```

`resource` is optional; required when seeding a named collection inside a multi-resource bag
(`{ "users": [], "posts": [] }`).

### Update mock

```http
PATCH /api/mocks/:id
```

Partial updates supported for `name`, `description`, `sampleData`, `latency`, `methods`, `tags`,
`isPublic`, `accessToken`, `validateRequests`, `responseHeaders`, `scenarios`, `defaultScenario`,
`customRoutes`, `scriptRules`, `rateLimitMax`.

### Delete mock

```http
DELETE /api/mocks/:id
```

Also deletes related request logs (Mongo and memory stores).

### Request logs

```http
GET /api/mocks/:id/logs?limit=50
```

Each log may include `requestBody` and `requestHeaders` (subset) so the UI can replay method, path,
body, and relevant headers.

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

### Multi-resource

When `sampleData` is a bag of arrays (`{ "users": [...], "posts": [...] }`):

```http
GET    /mock/:slug/r/:resource
POST   /mock/:slug/r/:resource
GET    /mock/:slug/r/:resource/:id
PATCH  /mock/:slug/r/:resource/:id
DELETE /mock/:slug/r/:resource/:id
```

Root `GET /mock/:slug` returns `{ resources, data, urls }`. Schema validation (`validateRequests`)
applies to writes on `/r/:resource` as well.

### Custom routes

Configured via `customRoutes` on the mock (PATCH or create). Matched under `/mock/:slug…` before
default CRUD. Modes: `static`, `collection`, `item`, `resource`.

### Script rules

Safe if/then rules (`scriptRules`) evaluated before CRUD. First match wins — no eval.

### Collection query params

| Param | Description |
| --- | --- |
| `q` | Full-text search across serialized row JSON |
| `page` / `limit` | Pagination (returns `{ data, meta }`) |
| `_sort` / `_order` | Sort field + `asc` \| `desc` |
| any field | Exact match filter (`?role=admin`) |

### Per-mock rate limit

`rateLimitMax` on the mock: requests per window for that slug. `null` = server `MOCK_RATE_LIMIT_MAX`.
`0` = unlimited for that mock.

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

Implemented with the `graphql` package (schema built in `buildGraphQLSchema`) — not GraphQL Yoga.

Common operations:

- `items` / `item(id)` for collections
- `data` for single-document mocks
- Per-resource fields (e.g. `users`, `posts`) when sample is a bag of arrays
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
