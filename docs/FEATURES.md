# MockFlow features

## Core

| Feature | Description |
| --- | --- |
| JSON → live API | Paste sample JSON; get `/mock/:slug` REST + GraphQL |
| Schema inference | Nested objects/arrays, nullable merge, OpenAPI sketch |
| REST CRUD | Filter, `q` search, sort, pagination on collections |
| GraphQL | Query/mutation surface generated from the same sample |
| Network chaos | Per-mock delay, error %, timeout % |
| Request logs | Method, path, status, duration, scenario flags |
| Rate limits | Separate budgets for management vs public mocks |

## Advanced (mock detail page)

| Feature | How to use |
| --- | --- |
| **Current slug** | Shown on Endpoints + mock page with Copy slug / Copy URL |
| **Scenarios** | `X-MockFlow-Scenario: empty\|unauthorized\|not_found` or `?__scenario=` |
| **Bearer auth** | Enable token → require `Authorization: Bearer …` |
| **Validate writes** | Reject POST/PUT/PATCH that fail inferred schema |
| **Seed data** | Append N synthetic rows to a collection |
| **Clone** | Duplicate mock under a new slug |
| **Export pack** | Download OpenAPI + MSW + MockFlow JSON |
| **Client snippets** | fetch, axios, React Query, curl, GraphQL, MSW |
| **Custom headers** | Extra response headers on every successful mock reply |

## Newer developer tools

| Feature | How to use |
| --- | --- |
| **Disk persistence** | `MEMORY_PERSIST=true` (default) saves to `server/data/mocks.json` so restarts keep slugs |
| **JSON file import** | Create page → Choose file → load `.json` into Sample JSON |
| **One-off delay** | `X-MockFlow-Delay: 1500` (ms) on a single request |
| **One-off status** | `X-MockFlow-Status: 418` forces that status, keeps body |
| **Log replay** | Mock detail → Recent requests → Replay (method, path, body, headers) |
| **Custom routes** | Mock detail → Custom routes JSON → paths like `/api/v2/users/:id` |
| **Multi-resource** | Sample `{ "users": [], "orders": [] }` → `/mock/:slug/r/users` |
| **Management API key** | `MANAGEMENT_API_KEY` + Endpoints page key field (`X-MockFlow-Key`) |
| **Per-mock rate limit** | `rateLimitMax` on mock (0 = unlimited for that slug) |
| **Script rules** | Safe if/then JSON rules (path/query/header matches → status/body) |
| **OpenAPI import** | Create → OpenAPI → publish (`POST /api/mocks/from-openapi`). Array examples → live `/r/:resource` CRUD; other ops stay static stubs |
| **Deploy recipes** | `deploy/render.yaml`, `deploy/fly.toml` |

### Persistence notes

- Enabled when `USE_MEMORY_STORE=true` and `MEMORY_PERSIST=true` and `NODE_ENV` is not `test`
- File path: `server/data/mocks.json` (gitignored) or override with `MEMORY_DATA_PATH`
- MongoDB mode does not use this file

### Header override examples

```bash
SLUG=your-current-slug

# Force 1.5s latency once
curl -s "http://localhost:4000/mock/$SLUG" -H 'X-MockFlow-Delay: 1500'

# Force HTTP 503 once (body still returned from CRUD)
curl -s -D- "http://localhost:4000/mock/$SLUG" -H 'X-MockFlow-Status: 503'

# Scenario + delay together
curl -s "http://localhost:4000/mock/$SLUG" \
  -H 'X-MockFlow-Scenario: empty' \
  -H 'X-MockFlow-Delay: 800'
```

## Where to read in the UI

- In-app guide: http://localhost:5173/docs  
- Endpoints list: http://localhost:5173/  
- Create + import: http://localhost:5173/new  
