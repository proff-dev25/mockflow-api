import { useMemo, useState } from 'react';
import type { MockScenario } from '../lib/api';

type Props = {
  restUrl: string;
  graphqlUrl: string;
  accessToken?: string | null;
  scenarios?: MockScenario[];
};

function parseExtraHeaders(raw: string): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf(':');
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (key) headers[key] = value;
  }
  return headers;
}

export function Playground({ restUrl, graphqlUrl, accessToken, scenarios = [] }: Props) {
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('');
  const [body, setBody] = useState('{\n  "email": "new@example.com",\n  "role": "engineer"\n}');
  const [extraHeaders, setExtraHeaders] = useState('');
  const [mode, setMode] = useState<'rest' | 'graphql'>('rest');
  const [scenario, setScenario] = useState('');
  const [oneOffDelay, setOneOffDelay] = useState('');
  const [oneOffStatus, setOneOffStatus] = useState('');
  const [gqlQuery, setGqlQuery] = useState(
    'query {\n  items { id email }\n  meta { resourceName requestCount }\n}',
  );
  const [result, setResult] = useState<string>('// response appears here after Send request');
  const [status, setStatus] = useState<string>('—');
  const [busy, setBusy] = useState(false);

  const bodyUsed = method !== 'GET' && method !== 'DELETE' && method !== 'HEAD';

  const fullRestUrl = useMemo(() => {
    const suffix = !path ? '' : path.startsWith('/') || path.startsWith('?') ? path : `/${path}`;
    let url = `${restUrl}${suffix}`;
    if (scenario && !url.includes('__scenario=')) {
      url += (url.includes('?') ? '&' : '?') + `__scenario=${encodeURIComponent(scenario)}`;
    }
    return url;
  }, [restUrl, path, scenario]);

  function authHeaders(): Record<string, string> {
    const headers: Record<string, string> = { ...parseExtraHeaders(extraHeaders) };
    if (accessToken && !headers.Authorization && !headers.authorization) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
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
        const res = await fetch(fullRestUrl, {
          method,
          headers: {
            ...authHeaders(),
            ...(bodyUsed ? { 'Content-Type': 'application/json' } : {}),
          },
          body: bodyUsed ? body : undefined,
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
    <div className="panel space-y-4 border-[var(--color-accent)]/30 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">Try this API</h3>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Built-in request tester — pick method, edit path / body, then Send (same idea as the tool
            input panels in DevTools Lab).
          </p>
        </div>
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
            placeholder="e.g. 1500"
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
            placeholder="e.g. 503"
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
        <div className="space-y-3">
          <label className="block space-y-2 text-xs">
            <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Method + path / query
            </span>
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
                placeholder="leave empty for collection · or /1 · or ?q=admin&limit=10"
                className="focus-ring border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </label>

          <label className="block space-y-2 text-xs">
            <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Full request URL
            </span>
            <code className="block overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-xs text-[var(--color-accent-2)]">
              {method} {fullRestUrl}
            </code>
          </label>

          <label className="block space-y-2 text-xs">
            <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Request body (JSON){bodyUsed ? '' : ' — unused for GET/DELETE'}
            </span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={7}
              disabled={!bodyUsed}
              spellCheck={false}
              placeholder='{ "email": "new@example.com" }'
              className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-sm disabled:cursor-not-allowed disabled:opacity-45"
            />
          </label>

          <label className="block space-y-2 text-xs">
            <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
              Extra headers (one per line: Name: value)
            </span>
            <textarea
              value={extraHeaders}
              onChange={(e) => setExtraHeaders(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder={'X-Request-Id: demo\nAccept: application/json'}
              className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-sm"
            />
          </label>
        </div>
      ) : (
        <label className="block space-y-2 text-xs">
          <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">
            GraphQL query
          </span>
          <p className="font-mono text-[10px] text-[var(--color-muted)]">{graphqlUrl}</p>
          <textarea
            value={gqlQuery}
            onChange={(e) => setGqlQuery(e.target.value)}
            rows={8}
            spellCheck={false}
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-sm"
          />
        </label>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy}
          className="focus-ring bg-[var(--color-accent)] px-5 py-2.5 font-display text-sm font-semibold text-[var(--color-ink)] disabled:opacity-50"
        >
          {busy ? 'Running…' : 'Send request'}
        </button>
        <span className="text-xs text-[var(--color-muted)]">{status}</span>
      </div>

      <label className="block space-y-2 text-xs">
        <span className="uppercase tracking-[0.14em] text-[var(--color-muted)]">Response</span>
        <pre className="max-h-80 overflow-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-4 text-xs leading-relaxed text-[var(--color-accent-2)]">
          {result}
        </pre>
      </label>
    </div>
  );
}
