# Contributing

## Development

```bash
npm install
cp server/.env.example server/.env   # USE_MEMORY_STORE=true by default is fine
npm run dev
```

- UI: http://localhost:5173
- API: http://localhost:4000

## Checks before PR

```bash
npm run lint
npm test
npm run test:e2e
npm run build
```

## Conventions

- TypeScript strict mode on both packages
- Keep store logic behind `services/store.ts` (memory vs Mongo)
- Public mock traffic goes through latency + rate-limit middleware
- Prefer focused unit tests for inference/engine; use e2e for HTTP contracts
