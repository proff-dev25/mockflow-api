# Architecture

```
┌─────────────────┐     ┌──────────────────────────────────────────┐
│  React client   │────▶│  Express API                             │
│  Vite + TW CSS  │     │  /api/mocks  management                  │
└─────────────────┘     │  /mock/:slug REST + GraphQL              │
                        │  latency + rate-limit middleware         │
                        └───────────────┬──────────────────────────┘
                                        │
                        ┌───────────────▼──────────────────────────┐
                        │  Store abstraction                       │
                        │  MemoryStore  |  MongoStore (Mongoose)   │
                        └───────────────┬──────────────────────────┘
                                        │
                        ┌───────────────▼──────────────────────────┐
                        │  Schema inference + MockDataEngine       │
                        │  OpenAPI export · GraphQL schema builder │
                        └──────────────────────────────────────────┘
```

## Request path for a public mock

1. Rate limiter (`MOCK_RATE_LIMIT_MAX`)
2. Load mock by slug from store
3. Request logger (records status/duration after response)
4. Latency middleware (delay → timeout roll → error roll)
5. REST handler or GraphQL (`graphql` package / `buildGraphQLSchema`)
6. Persist mutated JSON document back to store

## Schema inference

`inferSchema(sample)` walks the JSON tree, merges array item shapes, marks missing keys nullable, and guesses a resource name (`users`, `products`, …) from common field hints.

## Persistence

Set `USE_MEMORY_STORE=true` for zero-dependency local demos and CI. Production should use MongoDB via `MONGODB_URI` (see `docker-compose.yml`).
