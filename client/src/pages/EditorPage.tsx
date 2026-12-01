import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { JsonEditor } from '../components/JsonEditor';
import { LatencyControls } from '../components/LatencyControls';
import { api, type LatencyConfig } from '../lib/api';

const DEFAULT_JSON = `[
  {
    "id": "1",
    "email": "ada@lovelace.dev",
    "role": "admin",
    "active": true,
    "profile": { "team": "platform", "level": 4 }
  },
  {
    "id": "2",
    "email": "grace@hopper.dev",
    "role": "engineer",
    "active": true,
    "profile": { "team": "compilers", "level": 5 }
  }
]`;

const EXAMPLES = [
  {
    label: 'Users (array)',
    name: 'Users API',
    description: 'Demo user collection',
    json: DEFAULT_JSON,
  },
  {
    label: 'Products (array)',
    name: 'Products API',
    description: 'Product catalog collection',
    json: `[
  { "id": "1", "name": "Laptop", "price": 1299, "inStock": true },
  { "id": "2", "name": "Mouse", "price": 49, "inStock": true }
]`,
  },
  {
    label: 'Single object',
    name: 'Profile API',
    description: 'One document (not a list)',
    json: `{
  "id": "me",
  "displayName": "Ada",
  "plan": "pro"
}`,
  },
  {
    label: 'Multi-resource',
    name: 'Shop API',
    description: 'Several collections in one mock — /r/users, /r/orders',
    json: `{
  "users": [
    { "id": "1", "email": "ada@shop.dev", "role": "admin" }
  ],
  "orders": [
    { "id": "1", "userId": "1", "total": 42 }
  ]
}`,
  },
];

export function EditorPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('Users API');
  const [description, setDescription] = useState('Demo user collection with nested profile objects');
  const [raw, setRaw] = useState(DEFAULT_JSON);
  const [latency, setLatency] = useState<LatencyConfig>({
    delayMs: 120,
    errorRate: 0,
    timeoutRate: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const parseState = useMemo(() => {
    try {
      const sampleData = JSON.parse(raw);
      return { sampleData, error: null as string | null };
    } catch (err) {
      return {
        sampleData: null,
        error: err instanceof Error ? err.message : 'Invalid JSON',
      };
    }
  }, [raw]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!parseState.sampleData) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.createMock({
        name,
        description,
        sampleData: parseState.sampleData,
        latency,
      });
      navigate(`/m/${res.data.slug}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create mock');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="animate-rise space-y-8">
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent-2)]">New mock</p>
        <h1 className="font-display text-4xl font-bold tracking-tight">Compose an endpoint</h1>
        <p className="max-w-2xl text-sm text-[var(--color-muted)]">
          You are creating a <strong className="text-[var(--color-text)]">whole fake API</strong>, not a
          single user. After publish, MockFlow shows your <strong className="text-[var(--color-text)]">slug</strong>{' '}
          on the next page — use that in curl.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
          Load example
        </span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setName(ex.name);
              setDescription(ex.description);
              setRaw(ex.json);
            }}
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            {ex.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="panel space-y-5 p-5">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-[var(--color-muted)]">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
              placeholder="Users API"
              required
            />
            <span className="text-xs text-[var(--color-muted)]">
              Display label only (e.g. “Users API”, “Orders API”). The URL slug is generated for you.
            </span>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-[var(--color-muted)]">
              Description
            </span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
              placeholder="Optional note for yourself / teammates"
            />
            <span className="text-xs text-[var(--color-muted)]">Optional. Not sent to API clients.</span>
          </label>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-[0.16em] text-[var(--color-muted)]">
                Import JSON or OpenAPI
              </span>
              <div className="flex flex-wrap gap-2">
                <label className="focus-ring cursor-pointer border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">
                  JSON file
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const text = await file.text();
                        JSON.parse(text);
                        setRaw(text);
                        if (!name || name === 'Users API') {
                          setName(file.name.replace(/\.json$/i, '') || 'Imported API');
                        }
                      } catch {
                        setSubmitError('Imported file is not valid JSON');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                <label className="focus-ring cursor-pointer border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">
                  OpenAPI → publish
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setSubmitting(true);
                      setSubmitError(null);
                      try {
                        const text = await file.text();
                        const openapi = JSON.parse(text) as unknown;
                        const res = await api.createFromOpenApi(openapi, name || undefined);
                        navigate(`/m/${res.data.slug}`);
                      } catch (err) {
                        setSubmitError(
                          err instanceof Error ? err.message : 'OpenAPI import failed',
                        );
                      } finally {
                        setSubmitting(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <JsonEditor value={raw} onChange={setRaw} error={parseState.error} />
            <p className="text-xs text-[var(--color-muted)]">
              <strong className="text-[var(--color-text)]">Sample JSON</strong> — use{' '}
              <code className="text-[var(--color-accent)]">[ ... ]</code> for one collection, a single
              object for one document, or{' '}
              <code className="text-[var(--color-accent)]">{'{ "users": [], "orders": [] }'}</code> for
              multi-resource (<code>/r/users</code>, <code>/r/orders</code>). OpenAPI import creates the
              mock + custom route map automatically.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel space-y-4 p-5">
            <h2 className="font-display text-lg font-semibold">Network chaos</h2>
            <p className="text-xs text-[var(--color-muted)]">
              Optional. Leave at 0 for a normal fast mock; raise latency/errors to test loading and
              failure UI.
            </p>
            <LatencyControls value={latency} onChange={setLatency} />
          </div>

          <div className="panel space-y-3 p-5 text-sm text-[var(--color-muted)]">
            <h2 className="font-display text-lg font-semibold text-[var(--color-text)]">
              After you publish
            </h2>
            <ul className="space-y-2">
              <li>You’ll land on the mock page with a highlighted <strong className="text-[var(--color-text)]">current slug</strong></li>
              <li>Copy that slug into curl: <code className="text-[var(--color-accent)]">/mock/YOUR_SLUG</code></li>
              <li>Or open Endpoints anytime to see all live slugs</li>
            </ul>
          </div>

          {submitError ? <p className="text-sm text-[var(--color-danger)]">{submitError}</p> : null}

          <button
            type="submit"
            disabled={Boolean(parseState.error) || submitting}
            className="focus-ring w-full bg-[var(--color-accent)] px-4 py-3 font-display text-sm font-semibold text-[var(--color-ink)] disabled:opacity-40"
          >
            {submitting ? 'Provisioning…' : 'Publish mock endpoint'}
          </button>
        </div>
      </div>
    </form>
  );
}
