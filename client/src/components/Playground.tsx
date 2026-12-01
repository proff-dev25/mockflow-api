import { useState } from 'react';
import type { MockScenario } from '../lib/api';

type Props = {
  restUrl: string;
  graphqlUrl: string;
  accessToken?: string | null;
  scenarios?: MockScenario[];
};

export function Playground({ restUrl, graphqlUrl, accessToken, scenarios = [] }: Props) {
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('');
  const [body, setBody] = useState('{\n  "email": "new@example.com"\n}');
  const [mode, setMode] = useState<'rest' | 'graphql'>('rest');
  const [scenario, setScenario] = useState('');
  const [oneOffDelay, setOneOffDelay] = useState('');
  const [oneOffStatus, setOneOffStatus] = useState('');
  const [gqlQuery, setGqlQuery] = useState(
    'query {\n  items { id email }\n  meta { resourceName requestCount }\n}',
  );
  const [result, setResult] = useState<string>('// response appears here');
  const [status, setStatus] = useState<string>('—');
  const [busy, setBusy] = useState(false);

  function authHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (scenario) headers['X-MockFlow-Scenario'] = scenario;
    const delay = Number(oneOffDelay);
    if (oneOffDelay.trim() && Number.isFinite(delay) && delay >= 0) {
      headers['X-MockFlow-Delay'] = String(Math.min(30_000, delay));
    }
    const forced = Number(oneOffStatus);
    if (oneOffStatus.trim() && Number.isFinite(forced) && forced >= 100 && forced <= 599) {
      headers['X-MockFlow-Status'] = String(forced);
    }
    return headers;
  }

  async function run() {
    setBusy(true);
    const started = performance.now();
    try {
      if (mode === 'rest') {
        let url = `${restUrl}${path.startsWith('/') || !path ? path : `/${path}`}`;
        if (scenario && !url.includes('__scenario=')) {
          url += (url.includes('?') ? '&' : '?') + `__scenario=${encodeURIComponent(scenario)}`;
        }
        const res = await fetch(url, {
          method,
          headers: {
            ...authHeaders(),
            ...(method === 'GET' || method === 'DELETE'
              ? {}
              : { 'Content-Type': 'application/json' }),
          },
          body: method === 'GET' || method === 'DELETE' ? undefined : body,
        });
        const text = await res.text();
        const elapsed = Math.round(performance.now() - started);
        const scenarioHeader = res.headers.get('X-MockFlow-Scenario');
        setStatus(
          `${res.status} · ${elapsed}ms${scenarioHeader ? ` · scenario:${scenarioHeader}` : ''}`,
        );
        try {
          setResult(JSON.stringify(JSON.parse(text), null, 2));
        } catch {
          setResult(text || '(empty)');
        }
      } else {
        const res = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({ query: gqlQuery }),
        });
        const json = await res.json();
        const elapsed = Math.round(performance.now() - started);
        setStatus(`${res.status} · ${elapsed}ms`);
        setResult(JSON.stringify(json, null, 2));
      }
    } catch (err) {
      setStatus('error');
      setResult(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">Live playground</h3>
        <div className="flex gap-2 text-xs">
          {(['rest', 'graphql'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`focus-ring px-3 py-1.5 uppercase tracking-[0.14em] border transition-colors ${
                mode === m
                  ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                  : 'border-[var(--color-line)] text-[var(--color-muted)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {scenarios.length > 0 ? (
        <label className="block space-y-2 text-xs">
          <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">Scenario</span>
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          >
            <option value="">Normal CRUD (no scenario)</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name} → {s.statusCode}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-2 text-xs">
          <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
            One-off delay (ms)
          </span>
          <input
            type="number"
            min={0}
            max={30000}
            value={oneOffDelay}
            onChange={(e) => setOneOffDelay(e.target.value)}
            placeholder="X-MockFlow-Delay"
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          />
        </label>
        <label className="block space-y-2 text-xs">
          <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
            One-off status
          </span>
          <input
            type="number"
            min={100}
            max={599}
            value={oneOffStatus}
            onChange={(e) => setOneOffStatus(e.target.value)}
            placeholder="X-MockFlow-Status"
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          />
        </label>
      </div>

      {accessToken ? (
        <p className="text-xs text-[var(--color-warn)]">
          Auth gate on — playground sends Bearer token automatically.
        </p>
      ) : null}

      {mode === 'rest' ? (
        <div className="grid gap-3 md:grid-cols-[120px_1fr]">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="focus-ring border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          >
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="/1 or ?q=admin&limit=10"
            className="focus-ring border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          />
          {method !== 'GET' && method !== 'DELETE' ? (
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              className="focus-ring md:col-span-2 border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-sm"
            />
          ) : null}
        </div>
      ) : (
        <textarea
          value={gqlQuery}
          onChange={(e) => setGqlQuery(e.target.value)}
          rows={8}
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-sm"
        />
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="focus-ring bg-[var(--color-accent)] px-4 py-2 font-display text-sm font-semibold text-[var(--color-ink)] disabled:opacity-50"
        >
          {busy ? 'Running…' : 'Send request'}
        </button>
        <span className="text-xs text-[var(--color-muted)]">{status}</span>
      </div>

      <pre className="max-h-80 overflow-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-4 text-xs leading-relaxed text-[var(--color-accent-2)]">
        {result}
      </pre>
    </div>
  );
}
