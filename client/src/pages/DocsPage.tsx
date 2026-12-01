import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border border-[var(--color-line)] bg-[var(--color-panel)]/50 p-5 sm:grid-cols-[48px_1fr]">
      <div className="font-display text-2xl font-bold text-[var(--color-accent)]">{n}</div>
      <div className="space-y-2">
        <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{title}</h3>
        <div className="space-y-2 text-sm leading-relaxed text-[var(--color-muted)]">{children}</div>
      </div>
    </div>
  );
}

export function DocsPage() {
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-12">
      <header className="space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent-2)]">Guide</p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          MockFlow — what it is and what to do
        </h1>
        <p className="text-base leading-relaxed text-[var(--color-muted)]">
          MockFlow is a developer tool that turns <strong className="text-[var(--color-text)]">sample JSON</strong>{' '}
          into a <strong className="text-[var(--color-text)]">live mock API</strong> (REST + GraphQL) with
          shareable URLs and network chaos controls (delay, errors, timeouts).
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Why this project exists</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--color-muted)]">
          <li>
            <strong className="text-[var(--color-text)]">Frontend work before the backend is ready</strong> —
            paste the JSON shape you expect, get a real URL your app can call.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">Share a fake API</strong> with teammates or QA without
            deploying a full service.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">Test slow / failing networks</strong> — latency and
            error sliders so you can build loading and error UI for real.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">Try GraphQL without writing a schema</strong> — inferred
            from your JSON.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Where to open the app</h2>
        <div className="space-y-2 text-sm text-[var(--color-muted)]">
          <p>
            While developing, use the UI here:{' '}
            <a className="text-[var(--color-accent)]" href="http://localhost:5173">
              http://localhost:5173
            </a>
          </p>
          <p>
            Port <code className="text-[var(--color-text)]">4000</code> is the <em>API server</em> (health,
            mocks, GraphQL) — not the docs site. Old links like{' '}
            <code className="text-[var(--color-text)]">http://localhost:4000/docs/API.md</code> are removed;
            they redirect to this page.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Menu explained</h2>
        <div className="overflow-x-auto border border-[var(--color-line)]">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <th className="p-3 font-normal">Menu</th>
                <th className="p-3 font-normal">What it does</th>
                <th className="p-3 font-normal">What you enter</th>
              </tr>
            </thead>
            <tbody className="text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">Endpoints</td>
                <td className="p-3">Lists every mock API you published</td>
                <td className="p-3">Nothing — click Open on a row</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">Create</td>
                <td className="p-3">Publishes a brand-new mock API from JSON</td>
                <td className="p-3">Name, JSON sample, latency sliders</td>
              </tr>
              <tr>
                <td className="p-3 text-[var(--color-text)]">Docs</td>
                <td className="p-3">This guide</td>
                <td className="p-3">Read only</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm text-[var(--color-muted)]">
          Important: <strong className="text-[var(--color-text)]">Create</strong> means “create a whole fake
          API”, not “create one user row”. To add a user to an existing Users mock, use POST in the
          playground (step 4 below).
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">What to do — step by step</h2>
        <div className="space-y-4">
          <Step n={1} title="Start the app">
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`cd mockflow-api
npm install
npm run dev`}
            </pre>
            <p>
              Then open{' '}
              <a className="text-[var(--color-accent)]" href="http://localhost:5173">
                http://localhost:5173
              </a>
              . Keep that terminal running.
            </p>
          </Step>

          <Step n={2} title="Publish your first mock (Create)">
            <p>
              Click <Link to="/new" className="text-[var(--color-accent)]">Create</Link>. Keep the default
              users JSON or paste your own. Optionally set latency (e.g. 120ms). Click{' '}
              <strong className="text-[var(--color-text)]">Publish mock endpoint</strong>.
            </p>
            <p>
              You get a unique <strong className="text-[var(--color-text)]">slug</strong> like{' '}
              <code className="text-[var(--color-accent)]">users-api-xxxxx</code> and URLs:
            </p>
            <ul className="list-disc pl-5">
              <li>
                REST: <code className="text-[var(--color-accent)]">http://localhost:4000/mock/YOUR_SLUG</code>
              </li>
              <li>
                GraphQL:{' '}
                <code className="text-[var(--color-accent)]">http://localhost:4000/mock/YOUR_SLUG/graphql</code>
              </li>
            </ul>
          </Step>

          <Step n={3} title="Call the mock (playground or curl)">
            <p>
              On the mock detail page, use <strong className="text-[var(--color-text)]">Live playground</strong>{' '}
              — GET with empty path lists data. Or in a second terminal (replace the slug):
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`# discover current slugs
curl -s http://localhost:4000/api/mocks

SLUG=paste-slug-from-ui-here
curl -s "http://localhost:4000/mock/$SLUG"
curl -s "http://localhost:4000/mock/$SLUG?role=admin"
curl -s "http://localhost:4000/mock/$SLUG/1"`}
            </pre>
            <p>
              Never invent a slug. Copy it from Endpoints / the mock page /{' '}
              <code className="text-[var(--color-text)]">/api/mocks</code>. Wrong slug →{' '}
              <code className="text-[var(--color-text)]">Mock endpoint not found</code>.
            </p>
          </Step>

          <Step n={4} title="Add a user to an existing Users mock">
            <p>Open the mock → playground → method POST → body:</p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`{
  "email": "new@dev.com",
  "role": "user",
  "active": true,
  "profile": { "team": "mobile", "level": 1 }
}`}
            </pre>
            <p>Send request. Or:</p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`curl -s "http://localhost:4000/mock/$SLUG" \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"new@dev.com","role":"user","active":true,"profile":{"team":"mobile","level":1}}'`}
            </pre>
          </Step>

          <Step n={5} title="Create a different API (products, orders, …)">
            <p>
              You are not limited to Users. Go to{' '}
              <Link to="/new" className="text-[var(--color-accent)]">Create</Link> again, change the name,
              paste new JSON, publish. Example products payload:
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`[
  { "id": "1", "name": "Laptop", "price": 1299 },
  { "id": "2", "name": "Mouse", "price": 49 }
]`}
            </pre>
            <p>
              A new row appears under Endpoints with a new slug. Each mock is a separate fake API.
            </p>
          </Step>

          <Step n={6} title="Test slow / failing API behavior">
            <p>On the mock detail page, under Latency config:</p>
            <ul className="list-disc pl-5">
              <li>
                <strong className="text-[var(--color-text)]">Latency</strong> — response waits (e.g. 2000ms)
              </li>
              <li>
                <strong className="text-[var(--color-text)]">Error rate 100%</strong> — returns HTTP 500 with{' '}
                <code className="text-[var(--color-text)]">"mock": true</code>
              </li>
              <li>
                <strong className="text-[var(--color-text)]">Timeout rate</strong> — returns HTTP 504
              </li>
            </ul>
            <p>Click Save, then Send in the playground. Use this to verify loading and error UI.</p>
          </Step>

          <Step n={7} title="Try GraphQL">
            <p>Playground → switch to GraphQL → Send, or:</p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`curl -s "http://localhost:4000/mock/$SLUG/graphql" \\
  -H 'Content-Type: application/json' \\
  -d '{"query":"query { items { id email } meta { resourceName } }"}'`}
            </pre>
          </Step>

          <Step n={8} title="Point your real app at the mock">
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`# .env.local
VITE_API_URL=http://localhost:4000/mock/YOUR_SLUG`}
            </pre>
            <p>
              When the real backend is ready, change that env value — no mock code left in your app.
            </p>
          </Step>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Finding your current slug</h2>
        <p className="text-sm text-[var(--color-muted)]">
          With <code className="text-[var(--color-text)]">MEMORY_PERSIST=true</code> (default), mocks are
          saved to <code className="text-[var(--color-text)]">server/data/mocks.json</code> and keep the
          same slug across restarts. Still copy the live slug from the UI if unsure — never reuse a slug
          from old chat notes after you deleted the mock.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--color-muted)]">
          <li>
            <Link to="/" className="text-[var(--color-accent)]">
              Endpoints
            </Link>{' '}
            — each row shows <strong className="text-[var(--color-text)]">Current slug</strong> + Copy
            slug / Copy URL
          </li>
          <li>
            Mock detail page (after Publish or Open) — slug is highlighted under the title
          </li>
          <li>
            Or: <code className="text-[var(--color-accent)]">curl -s http://localhost:4000/api/mocks</code>
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Advanced features (mock detail page)</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Open any mock → scroll to <strong className="text-[var(--color-text)]">Developer controls</strong>,{' '}
          <strong className="text-[var(--color-text)]">Response scenarios</strong>, and{' '}
          <strong className="text-[var(--color-text)]">Client snippets</strong>.
        </p>
        <div className="space-y-4 text-sm text-[var(--color-muted)]">
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Response scenarios
            </h3>
            <p>
              Switch canned responses without changing your app. Built-ins: <code className="text-[var(--color-accent)]">empty</code>,{' '}
              <code className="text-[var(--color-accent)]">unauthorized</code>,{' '}
              <code className="text-[var(--color-accent)]">not_found</code>.
            </p>
            <p>
              In the playground: pick a Scenario from the dropdown. Or curl:
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`curl -s "http://localhost:4000/mock/$SLUG" \\
  -H 'X-MockFlow-Scenario: unauthorized'
# or: ?__scenario=empty`}
            </pre>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Bearer auth gate
            </h3>
            <p>
              Developer controls → <strong className="text-[var(--color-text)]">Enable token</strong>. Copy
              the token. Requests without{' '}
              <code className="text-[var(--color-accent)]">Authorization: Bearer …</code> get 401. The
              playground sends the token automatically when auth is on.
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Validate writes
            </h3>
            <p>
              Toggle on to reject POST/PUT/PATCH bodies that don’t match the inferred schema (useful for
              testing client validation / error handling).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Seed data
            </h3>
            <p>
              On collection mocks, set a count and click <strong className="text-[var(--color-text)]">Seed data</strong>{' '}
              to append synthetic rows for table/pagination UI tests.
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Client snippets
            </h3>
            <p>
              Copy ready-made <strong className="text-[var(--color-text)]">fetch</strong>, axios, React Query,
              curl, GraphQL, or MSW handler code for this mock’s URL (and token if enabled).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Export pack / Clone / Custom headers
            </h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-[var(--color-text)]">Export pack</strong> — downloads JSON with
                OpenAPI + MSW + MockFlow config
              </li>
              <li>
                <strong className="text-[var(--color-text)]">Clone</strong> — duplicates the mock under a new
                slug so you can experiment safely
              </li>
              <li>
                <strong className="text-[var(--color-text)]">Custom response headers</strong> — one{' '}
                <code className="text-[var(--color-accent)]">Header: value</code> per line (e.g.{' '}
                <code className="text-[var(--color-accent)]">Cache-Control: no-store</code>), then Save
                headers
              </li>
            </ul>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Disk persistence (keeps slugs after restart)
            </h3>
            <p>
              Default <code className="text-[var(--color-accent)]">MEMORY_PERSIST=true</code> writes mocks to{' '}
              <code className="text-[var(--color-accent)]">server/data/mocks.json</code>. Restart{' '}
              <code className="text-[var(--color-text)]">npm run dev</code> and your endpoints (and slugs)
              come back.
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Import JSON file
            </h3>
            <p>
              On Create, click <strong className="text-[var(--color-text)]">Choose file</strong> to load a{' '}
              <code className="text-[var(--color-accent)]">.json</code> file into Sample JSON (or use Load
              example buttons).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              One-off delay / status headers
            </h3>
            <p>Chaos for a single request without changing saved mock settings:</p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`curl -s "http://localhost:4000/mock/$SLUG" -H 'X-MockFlow-Delay: 1500'
curl -s -D- "http://localhost:4000/mock/$SLUG" -H 'X-MockFlow-Status: 503'`}
            </pre>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Replay from request log
            </h3>
            <p>
              On the mock page → Recent requests → <strong className="text-[var(--color-text)]">Replay</strong>{' '}
              re-sends the captured method, path, body, and relevant headers (plus Bearer token if auth
              is enabled and was not already logged).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Custom route map
            </h3>
            <p>
              Mock detail → <strong className="text-[var(--color-text)]">Works with more apps</strong> →
              Custom routes JSON. Map paths your real frontend already calls:
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`[
  {
    "method": "GET",
    "path": "/api/v2/users/:id",
    "mode": "item",
    "description": "Alias to collection item CRUD"
  },
  {
    "method": "GET",
    "path": "/healthz",
    "mode": "static",
    "statusCode": 200,
    "body": { "ok": true }
  }
]`}
            </pre>
            <p>
              Then call{' '}
              <code className="text-[var(--color-accent)]">/mock/$SLUG/api/v2/users/1</code> — works for
              apps that are not stuck on a single <code>/mock/:slug</code> shape.
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Multi-resource mocks
            </h3>
            <p>
              Publish sample JSON like{' '}
              <code className="text-[var(--color-accent)]">{'{ "users": [], "orders": [] }'}</code>. Use{' '}
              <Link to="/new" className="text-[var(--color-accent)]">
                Create → Multi-resource example
              </Link>
              .
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`curl -s "http://localhost:4000/mock/$SLUG"          # lists resources
curl -s "http://localhost:4000/mock/$SLUG/r/users"
curl -s "http://localhost:4000/mock/$SLUG/r/orders/1"`}
            </pre>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Management API key
            </h3>
            <p>
              Set <code className="text-[var(--color-accent)]">MANAGEMENT_API_KEY</code> on the server so
              strangers cannot create/delete mocks on a public host. Paste the same key on the Endpoints
              page (saved in your browser). Mock traffic (<code>/mock/…</code>) stays separately gated by
              Bearer tokens.
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Per-mock rate limits
            </h3>
            <p>
              Developer controls → set requests/minute for that slug (empty = global{' '}
              <code className="text-[var(--color-accent)]">MOCK_RATE_LIMIT_MAX</code>,{' '}
              <code className="text-[var(--color-accent)]">0</code> = unlimited for that mock).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Script rules (safe if/then)
            </h3>
            <p>No eval — first matching rule returns a canned status/body:</p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`[
  {
    "enabled": true,
    "name": "force-404",
    "when": { "pathIncludes": "missing" },
    "then": { "statusCode": 404, "body": { "error": "not found" } }
  }
]`}
            </pre>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              OpenAPI import
            </h3>
            <p>
              Create → <strong className="text-[var(--color-text)]">OpenAPI → publish</strong> uploads an
              OpenAPI 3 / Swagger JSON file. Array examples become live{' '}
              <code className="text-[var(--color-accent)]">/r/:resource</code> CRUD; other operations stay
              as static response stubs (response meta reports both counts).
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Deploy recipes
            </h3>
            <p>
              Repo folder <code className="text-[var(--color-accent)]">deploy/</code> includes{' '}
              <code className="text-[var(--color-text)]">render.yaml</code> and{' '}
              <code className="text-[var(--color-text)]">fly.toml</code> starters labeled as{' '}
              <strong className="text-[var(--color-text)]">ephemeral demos</strong> (memory store). Set{' '}
              <code className="text-[var(--color-accent)]">MANAGEMENT_API_KEY</code> and{' '}
              <code className="text-[var(--color-accent)]">PUBLIC_BASE_URL</code>; switch to Mongo for
              durable data.
            </p>
          </div>
        </div>
        <p className="text-xs text-[var(--color-muted)]">
          Full feature matrix also lives in the repo at{' '}
          <code className="text-[var(--color-text)]">docs/FEATURES.md</code>.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Does it work for every project?</h2>
        <p className="text-sm text-[var(--color-muted)]">
          MockFlow is for <strong className="text-[var(--color-text)]">JSON REST / simple GraphQL
          prototypes</strong>. With custom routes + multi-resource + OpenAPI import it fits far more
          frontends. It is still not a full backend: no OAuth, gRPC, WebSockets, or arbitrary SQL.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Quick checklist</h2>
        <ul className="space-y-2 text-sm text-[var(--color-muted)]">
          <li>□ UI opens on http://localhost:5173</li>
          <li>□ Health JSON at http://localhost:4000/health</li>
          <li>□ Create → publish → slug appears under Endpoints</li>
          <li>□ GET mock URL returns your JSON</li>
          <li>□ POST adds an item; GraphQL query works</li>
          <li>□ Error rate 100% returns 500</li>
        </ul>
      </section>

      <section className="space-y-3 border border-[var(--color-line)] p-5">
        <h2 className="font-display text-xl font-semibold">Memory note</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Local quick-start uses <code className="text-[var(--color-text)]">USE_MEMORY_STORE=true</code>.
          With <code className="text-[var(--color-text)]">MEMORY_PERSIST=true</code> (default in{' '}
          <code className="text-[var(--color-text)]">.env.example</code>), mocks are written to{' '}
          <code className="text-[var(--color-text)]">server/data/mocks.json</code> and survive restarts.
          Set <code className="text-[var(--color-text)]">MEMORY_PERSIST=false</code> for ephemeral runs
          that wipe when the API process exits. For durable production data, use MongoDB (
          <code className="text-[var(--color-text)]">USE_MEMORY_STORE=false</code>).
        </p>
      </section>

      <div className="flex flex-wrap gap-3 pb-8">
        <Link
          to="/new"
          className="bg-[var(--color-accent)] px-4 py-2 font-display text-sm font-semibold text-[var(--color-ink)]"
        >
          Create a mock
        </Link>
        <Link
          to="/"
          className="border border-[var(--color-line)] px-4 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
        >
          View endpoints
        </Link>
      </div>
    </div>
  );
}
