import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlugBadge } from '../components/SlugBadge';
import { api, type MockEndpoint } from '../lib/api';
import { getManagementKey, setManagementKey } from '../lib/managementKey';

const SAMPLE = `[
  { "id": "1", "email": "ada@lovelace.dev", "role": "admin", "active": true },
  { "id": "2", "email": "grace@hopper.dev", "role": "engineer", "active": true }
]`;

export function DashboardPage() {
  const [mocks, setMocks] = useState<MockEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlightList, setHighlightList] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .listMocks()
      .then((res) => {
        if (alive) setMocks(res.data);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  function browseMocks() {
    const el = document.getElementById('endpoints');
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setHighlightList(true);
    window.setTimeout(() => setHighlightList(false), 1600);
  }

  const [mgmtKey, setMgmtKey] = useState(getManagementKey());

  return (
    <div className="space-y-12">
      <div className="border border-[var(--color-line)] bg-[var(--color-panel)]/40 p-4 text-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Management API key
            </div>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              If the server sets <code className="text-[var(--color-accent)]">MANAGEMENT_API_KEY</code>,
              paste it here so Create / list / edit work. Leave empty for open local demos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              value={mgmtKey}
              onChange={(e) => setMgmtKey(e.target.value)}
              placeholder="optional"
              className="focus-ring w-48 border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                setManagementKey(mgmtKey);
                window.location.reload();
              }}
              className="focus-ring border border-[var(--color-line)] px-3 py-2 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
            >
              Save key
            </button>
          </div>
        </div>
      </div>

      <section className="animate-rise grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-accent-2)] animate-pulse-line">
            Instant mock infrastructure
          </p>
          <h1 className="font-display text-5xl font-[800] leading-[0.95] tracking-tight sm:text-6xl">
            MockFlow
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--color-muted)]">
            Paste JSON. Infer a schema. Spin up shareable REST and GraphQL endpoints with
            configurable latency, error injection, and request telemetry.
          </p>
          <p className="max-w-xl rounded border border-[var(--color-line)] bg-[var(--color-ink)]/40 px-3 py-2 text-xs text-[var(--color-muted)]">
            To <strong className="text-[var(--color-text)]">test with input fields</strong> (method,
            path, JSON body, Send): create a mock → open it → use{' '}
            <strong className="text-[var(--color-text)]">Try this API</strong> on the detail page.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/new"
              className="focus-ring bg-[var(--color-accent)] px-5 py-3 font-display text-sm font-semibold text-[var(--color-ink)]"
            >
              Create endpoint
            </Link>
            <button
              type="button"
              onClick={browseMocks}
              className="focus-ring border border-[var(--color-line)] px-5 py-3 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
            >
              Browse mocks ↓
            </button>
          </div>
        </div>
        <pre className="animate-rise-delay panel overflow-auto p-5 text-xs leading-relaxed text-[var(--color-accent-2)]">
          {SAMPLE}
        </pre>
      </section>

      <div className="panel border-[var(--color-accent)]/25 p-4 text-sm text-[var(--color-muted)]">
        <strong className="text-[var(--color-accent)]">Persistence:</strong> with{' '}
        <code className="text-[var(--color-text)]">MEMORY_PERSIST=true</code>, mocks are saved to{' '}
        <code className="text-[var(--color-text)]">server/data/mocks.json</code> and survive restarts.
        Still prefer copying the <em className="text-[var(--color-text)]">current slug</em> from this
        list if anything looks stale.
      </div>

      <section
        id="endpoints"
        className={`scroll-mt-24 space-y-5 animate-rise-delay rounded-sm transition-[box-shadow,background-color] duration-500 ${
          highlightList
            ? 'bg-[var(--color-accent)]/5 shadow-[0_0_0_1px_var(--color-accent)]'
            : ''
        }`}
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Your endpoints</h2>
            <p className="text-sm text-[var(--color-muted)]">
              Each row shows the <strong className="text-[var(--color-text)]">live slug</strong> to use in
              curl / your app. (“Browse mocks” jumps here.)
            </p>
          </div>
          <span className="text-xs text-[var(--color-muted)]">{mocks.length} active</span>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--color-muted)]">Loading…</p>
        ) : error ? (
          <p className="text-sm text-[var(--color-danger)]">{error}</p>
        ) : mocks.length === 0 ? (
          <div className="panel space-y-3 p-8 text-sm text-[var(--color-muted)]">
            <p>No mocks yet — so there is no current slug.</p>
            <Link to="/new" className="inline-block text-[var(--color-accent)]">
              Create one →
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-line)] border border-[var(--color-line)]">
            {mocks.map((mock) => {
              const restUrl = mock.urls?.rest ?? `http://localhost:4000/mock/${mock.slug}`;
              return (
                <li
                  key={mock.id}
                  className="grid gap-4 bg-[var(--color-panel)]/60 p-4 lg:grid-cols-[1fr_auto] lg:items-center"
                >
                  <div className="space-y-3">
                    <Link
                      to={`/m/${mock.slug}`}
                      className="font-display text-lg font-semibold hover:text-[var(--color-accent)]"
                    >
                      {mock.name}
                    </Link>
                    <SlugBadge slug={mock.slug} restUrl={restUrl} />
                    <p className="text-xs text-[var(--color-muted)]">
                      {mock.schema.resourceName} ·{' '}
                      {mock.schema.isCollection ? 'collection' : 'document'} · {mock.requestCount}{' '}
                      requests · delay {mock.latency.delayMs}ms
                    </p>
                  </div>
                  <Link
                    to={`/m/${mock.slug}`}
                    className="focus-ring justify-self-start border border-[var(--color-line)] px-3 py-2 text-xs uppercase tracking-[0.14em] text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] lg:justify-self-end"
                  >
                    Open
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
