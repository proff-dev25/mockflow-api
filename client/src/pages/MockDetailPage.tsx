import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdvancedControls } from '../components/AdvancedControls';
import { LatencyControls } from '../components/LatencyControls';
import { Playground } from '../components/Playground';
import { SlugBadge } from '../components/SlugBadge';
import { SnippetsPanel } from '../components/SnippetsPanel';
import { api, type LatencyConfig, type MockEndpoint, type RequestLog } from '../lib/api';

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.16em] text-[var(--color-muted)]">{label}</span>
        <button
          type="button"
          className="focus-ring text-xs text-[var(--color-accent)]"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <code className="block overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-xs text-[var(--color-accent-2)]">
        {value}
      </code>
    </div>
  );
}

export function MockDetailPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [mock, setMock] = useState<MockEndpoint | null>(null);
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [latency, setLatency] = useState<LatencyConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const res = await api.getBySlug(slug);
    setMock(res.data);
    setLatency(res.data.latency);
    const logRes = await api.getLogs(res.data.id);
    setLogs(logRes.data);
  }

  useEffect(() => {
    let alive = true;
    refresh()
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load mock');
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  async function saveLatency() {
    if (!mock || !latency) return;
    setSaving(true);
    try {
      const res = await api.updateMock(mock.id, { latency });
      setMock(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!mock) return;
    if (!confirm(`Delete mock “${mock.name}”?`)) return;
    await api.deleteMock(mock.id);
    navigate('/');
  }

  if (error && !mock) {
    return (
      <div className="space-y-4">
        <p className="text-[var(--color-danger)]">{error}</p>
        <Link to="/" className="text-[var(--color-accent)]">
          Back to endpoints
        </Link>
      </div>
    );
  }

  if (!mock || !latency) {
    return <p className="text-sm text-[var(--color-muted)]">Loading mock…</p>;
  }

  const restUrl = mock.urls?.rest ?? `http://localhost:4000/mock/${mock.slug}`;
  const graphqlUrl = mock.urls?.graphql ?? `http://localhost:4000/mock/${mock.slug}/graphql`;

  return (
    <div className="animate-rise space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent-2)]">
            {mock.schema.isCollection ? 'Collection mock' : 'Document mock'}
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight">{mock.name}</h1>
          <div className="pt-2">
            <SlugBadge slug={mock.slug} restUrl={mock.urls?.rest ?? restUrl} size="lg" />
          </div>
          <p className="max-w-2xl text-sm text-[var(--color-muted)]">
            {mock.description || 'No description'} · resource{' '}
            <span className="text-[var(--color-text)]">{mock.schema.resourceName}</span> ·{' '}
            {mock.requestCount} total hits
          </p>
        </div>
        <button
          type="button"
          onClick={remove}
          className="focus-ring border border-[var(--color-danger)]/40 px-3 py-2 text-xs uppercase tracking-[0.14em] text-[var(--color-danger)]"
        >
          Delete
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel space-y-4 p-5">
          <h2 className="font-display text-lg font-semibold">Shareable URLs</h2>
          <CopyField label="REST" value={restUrl} />
          <CopyField label="GraphQL" value={graphqlUrl} />
          {mock.urls?.openapi ? <CopyField label="OpenAPI" value={mock.urls.openapi} /> : null}
        </div>

        <div className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Latency config</h2>
            <button
              type="button"
              onClick={saveLatency}
              disabled={saving}
              className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
          <LatencyControls value={latency} onChange={setLatency} />
        </div>
      </div>

      {mock.schemaPaths && mock.schemaPaths.length > 0 ? (
        <div className="panel p-5">
          <h2 className="mb-4 font-display text-lg font-semibold">Inferred schema paths</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
                <tr>
                  <th className="pb-3 pr-4 font-normal">Path</th>
                  <th className="pb-3 pr-4 font-normal">Type</th>
                  <th className="pb-3 font-normal">Nullable</th>
                </tr>
              </thead>
              <tbody>
                {mock.schemaPaths.map((row) => (
                  <tr key={row.path} className="border-t border-[var(--color-line)]">
                    <td className="py-2 pr-4 font-mono text-[var(--color-accent-2)]">{row.path}</td>
                    <td className="py-2 pr-4">{row.type}</td>
                    <td className="py-2">{row.nullable ? 'yes' : 'no'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <Playground
        restUrl={restUrl}
        graphqlUrl={graphqlUrl}
        accessToken={mock.accessToken}
        scenarios={mock.scenarios ?? []}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdvancedControls mock={mock} onChange={setMock} />
        <SnippetsPanel slug={mock.slug} />
      </div>

      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Recent requests</h2>
          <button
            type="button"
            onClick={() => refresh().catch(() => undefined)}
            className="focus-ring text-xs text-[var(--color-muted)] hover:text-[var(--color-accent)]"
          >
            Refresh
          </button>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No traffic yet. Hit the playground above.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-line)] text-sm">
            {logs.map((log) => (
              <li
                key={log.id}
                className="grid gap-2 py-3 sm:grid-cols-[90px_1fr_auto_auto] sm:items-center"
              >
                <span className="font-mono text-[var(--color-accent)]">{log.method}</span>
                <span className="truncate text-[var(--color-muted)]">{log.path}</span>
                <span className="text-xs text-[var(--color-muted)]">
                  {log.statusCode} · {log.durationMs}ms
                  {log.scenario ? ` · ${log.scenario}` : ''}
                  {log.errored ? ' · error' : ''}
                  {log.timedOut ? ' · timeout' : ''}
                </span>
                <button
                  type="button"
                  className="focus-ring justify-self-start text-[10px] uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)] sm:justify-self-end"
                  onClick={async () => {
                    const pathOnly = log.path.replace(/^https?:\/\/[^/]+/i, '');
                    const res = await fetch(pathOnly || log.path, {
                      method: log.method,
                      headers: mock.accessToken
                        ? { Authorization: `Bearer ${mock.accessToken}` }
                        : undefined,
                    });
                    const text = await res.text();
                    alert(`Replay ${log.method} → ${res.status}\n\n${text.slice(0, 800)}`);
                  }}
                >
                  Replay
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
