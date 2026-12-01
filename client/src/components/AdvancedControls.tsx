import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type MockEndpoint, type MockScenario } from '../lib/api';

const ALL_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

type Props = {
  mock: MockEndpoint;
  onChange: (mock: MockEndpoint) => void;
};

export function AdvancedControls({ mock, onChange }: Props) {
  const navigate = useNavigate();
  const [seedCount, setSeedCount] = useState(5);
  const [seedResource, setSeedResource] = useState(mock.resourceNames?.[0] ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [headerText, setHeaderText] = useState(
    Object.entries(mock.responseHeaders ?? {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n'),
  );

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMessage(null);
    try {
      await fn();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  function parseHeaders(text: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const idx = trimmed.indexOf(':');
      if (idx < 1) continue;
      out[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
    }
    return out;
  }

  const canSeedCollection = mock.schema.isCollection;
  const canSeedResource = (mock.resourceNames?.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="panel space-y-4 p-5">
        <h3 className="font-display text-lg font-semibold">Developer controls</h3>
        <p className="text-xs text-[var(--color-muted)]">
          Auth gate, schema validation, seeding, clone, and export — tools you usually wire by hand.
        </p>

        <label className="flex items-center justify-between gap-4 text-sm">
          <span>
            <span className="text-[var(--color-text)]">Public mock</span>
            <span className="block text-xs text-[var(--color-muted)]">
              When off, <code className="text-[var(--color-accent)]">/mock/:slug</code> returns 404
            </span>
          </span>
          <input
            type="checkbox"
            checked={mock.isPublic}
            onChange={(e) =>
              void run('public', async () => {
                const res = await api.updateMock(mock.id, { isPublic: e.target.checked });
                onChange(res.data);
              })
            }
            className="accent-[var(--color-accent)]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 text-sm">
          <span>
            <span className="text-[var(--color-text)]">Validate writes</span>
            <span className="block text-xs text-[var(--color-muted)]">
              Reject POST/PUT/PATCH bodies that don’t match inferred schema
            </span>
          </span>
          <input
            type="checkbox"
            checked={mock.validateRequests}
            onChange={(e) =>
              void run('validate', async () => {
                const res = await api.updateMock(mock.id, {
                  validateRequests: e.target.checked,
                });
                onChange(res.data);
              })
            }
            className="accent-[var(--color-accent)]"
          />
        </label>

        <div className="space-y-2 border-t border-[var(--color-line)] pt-4">
          <div className="text-sm text-[var(--color-text)]">Allowed methods</div>
          <p className="text-xs text-[var(--color-muted)]">
            HTTP verbs enabled on this mock’s public surface.
          </p>
          <div className="flex flex-wrap gap-3">
            {ALL_METHODS.map((method) => {
              const checked = mock.methods.includes(method);
              return (
                <label key={method} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={busy !== null}
                    onChange={(e) =>
                      void run('methods', async () => {
                        const next = e.target.checked
                          ? [...new Set([...mock.methods, method])]
                          : mock.methods.filter((m) => m !== method);
                        if (next.length === 0) {
                          setMessage('Keep at least one allowed method');
                          return;
                        }
                        const res = await api.updateMock(mock.id, { methods: next });
                        onChange(res.data);
                        setMessage('Allowed methods saved');
                      })
                    }
                    className="accent-[var(--color-accent)]"
                  />
                  <span className="font-mono text-[var(--color-accent-2)]">{method}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--color-line)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-[var(--color-text)]">Bearer auth gate</div>
              <div className="text-xs text-[var(--color-muted)]">
                Require <code className="text-[var(--color-accent)]">Authorization: Bearer …</code> on
                mock traffic
              </div>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                void run('token', async () => {
                  const res = await api.setToken(mock.id, !mock.accessToken);
                  onChange(res.data);
                  setMessage(
                    res.data.accessToken
                      ? 'Token enabled — copy it below into your client'
                      : 'Auth gate disabled',
                  );
                })
              }
              className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              {mock.accessToken ? 'Disable token' : 'Enable token'}
            </button>
          </div>
          {mock.accessToken ? (
            <code className="block overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-xs text-[var(--color-accent-2)]">
              {mock.accessToken}
            </code>
          ) : null}
        </div>

        <div className="space-y-2 border-t border-[var(--color-line)] pt-4">
          <div className="text-sm text-[var(--color-text)]">Custom response headers</div>
          <textarea
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            rows={3}
            placeholder={"X-Request-Id: mock-1\nCache-Control: no-store"}
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-xs"
          />
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void run('headers', async () => {
                const res = await api.updateMock(mock.id, {
                  responseHeaders: parseHeaders(headerText),
                });
                onChange(res.data);
                setMessage('Response headers saved');
              })
            }
            className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
          >
            Save headers
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[var(--color-line)] pt-4">
          {canSeedCollection || canSeedResource ? (
            <>
              <input
                type="number"
                min={1}
                max={100}
                value={seedCount}
                onChange={(e) => setSeedCount(Number(e.target.value))}
                className="focus-ring w-20 border border-[var(--color-line)] bg-[var(--color-ink)] px-2 py-1.5 text-sm"
              />
              {canSeedResource ? (
                <select
                  value={seedResource}
                  onChange={(e) => setSeedResource(e.target.value)}
                  className="focus-ring border border-[var(--color-line)] bg-[var(--color-ink)] px-2 py-1.5 text-sm"
                >
                  {canSeedCollection ? <option value="">Primary collection</option> : null}
                  {mock.resourceNames!.map((name) => (
                    <option key={name} value={name}>
                      Resource: {name}
                    </option>
                  ))}
                </select>
              ) : null}
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  void run('seed', async () => {
                    const resource =
                      canSeedResource && seedResource ? seedResource : undefined;
                    const res = await api.seedMock(mock.id, seedCount, resource);
                    onChange(res.data);
                    setMessage(
                      resource
                        ? `Seeded ${seedCount} rows into ${resource}`
                        : `Seeded ${seedCount} synthetic records`,
                    );
                  })
                }
                className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
              >
                Seed data
              </button>
            </>
          ) : null}
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void run('clone', async () => {
                const res = await api.cloneMock(mock.id);
                navigate(`/m/${res.data.slug}`);
              })
            }
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
          >
            Clone mock
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void run('export', async () => {
                const res = await api.getExport(mock.slug);
                const blob = new Blob([JSON.stringify(res.data, null, 2)], {
                  type: 'application/json',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${mock.slug}-export.json`;
                a.click();
                URL.revokeObjectURL(url);
                setMessage('Export downloaded (OpenAPI + MSW + mockflow pack)');
              })
            }
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
          >
            Export pack
          </button>
        </div>
        {message ? <p className="text-xs text-[var(--color-accent-2)]">{message}</p> : null}
        {busy ? <p className="text-xs text-[var(--color-muted)]">Working: {busy}…</p> : null}
      </div>

      <CompatibilityControls mock={mock} onChange={onChange} />
      <ScenariosEditor mock={mock} onChange={onChange} />
    </div>
  );
}

function CompatibilityControls({
  mock,
  onChange,
}: {
  mock: MockEndpoint;
  onChange: (mock: MockEndpoint) => void;
}) {
  const [rateLimit, setRateLimit] = useState(
    mock.rateLimitMax == null ? '' : String(mock.rateLimitMax),
  );
  const [routesJson, setRoutesJson] = useState(
    JSON.stringify(mock.customRoutes ?? [], null, 2),
  );
  const [rulesJson, setRulesJson] = useState(
    JSON.stringify(mock.scriptRules ?? [], null, 2),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMessage(null);
    try {
      await fn();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="panel space-y-4 p-5">
      <div>
        <h3 className="font-display text-lg font-semibold">Works with more apps</h3>
        <p className="text-xs text-[var(--color-muted)]">
          Custom paths, multi-resource URLs, per-mock rate limits, and safe if/then script rules.
        </p>
      </div>

      {(mock.resourceNames?.length ?? 0) > 0 ? (
        <div className="border border-[var(--color-line)] bg-[var(--color-ink)]/40 p-3 text-xs text-[var(--color-muted)]">
          <div className="mb-1 text-[var(--color-text)]">Multi-resource detected</div>
          <ul className="list-disc space-y-1 pl-4">
            {mock.resourceNames!.map((name) => (
              <li key={name}>
                <code className="text-[var(--color-accent)]">
                  /mock/{mock.slug}/r/{name}
                </code>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <label className="block space-y-2 text-sm">
        <span className="text-[var(--color-text)]">Per-mock rate limit</span>
        <span className="block text-xs text-[var(--color-muted)]">
          Requests per minute for this slug. Empty = server default. <code>0</code> = unlimited.
        </span>
        <div className="flex flex-wrap gap-2">
          <input
            type="number"
            min={0}
            value={rateLimit}
            onChange={(e) => setRateLimit(e.target.value)}
            placeholder="default"
            className="focus-ring w-28 border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void run('rate', async () => {
                const value =
                  rateLimit.trim() === '' ? null : Math.max(0, Number(rateLimit));
                const res = await api.updateMock(mock.id, { rateLimitMax: value });
                onChange(res.data);
                setMessage('Rate limit saved');
              })
            }
            className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
          >
            Save limit
          </button>
        </div>
      </label>

      <label className="block space-y-2 text-sm">
        <span className="text-[var(--color-text)]">Custom routes (JSON)</span>
        <span className="block text-xs text-[var(--color-muted)]">
          Map paths like <code>/api/v2/users/:id</code> → static body or CRUD. Modes:{' '}
          <code>static</code>, <code>collection</code>, <code>item</code>, <code>resource</code>.
        </span>
        <textarea
          value={routesJson}
          onChange={(e) => setRoutesJson(e.target.value)}
          rows={8}
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-xs"
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={() =>
            void run('routes', async () => {
              const customRoutes = JSON.parse(routesJson) as unknown;
              const res = await api.updateMock(mock.id, { customRoutes });
              onChange(res.data);
              setRoutesJson(JSON.stringify(res.data.customRoutes ?? [], null, 2));
              setMessage('Custom routes saved');
            })
          }
          className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
        >
          Save custom routes
        </button>
      </label>

      <label className="block space-y-2 text-sm">
        <span className="text-[var(--color-text)]">Script rules (JSON)</span>
        <span className="block text-xs text-[var(--color-muted)]">
          Safe if/then (no eval). Example: if path includes <code>force-404</code> → status 404.
        </span>
        <textarea
          value={rulesJson}
          onChange={(e) => setRulesJson(e.target.value)}
          rows={8}
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-3 font-mono text-xs"
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={() =>
            void run('rules', async () => {
              const scriptRules = JSON.parse(rulesJson) as unknown;
              const res = await api.updateMock(mock.id, { scriptRules });
              onChange(res.data);
              setRulesJson(JSON.stringify(res.data.scriptRules ?? [], null, 2));
              setMessage('Script rules saved');
            })
          }
          className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
        >
          Save script rules
        </button>
      </label>

      {message ? <p className="text-xs text-[var(--color-accent-2)]">{message}</p> : null}
      {busy ? <p className="text-xs text-[var(--color-muted)]">Working: {busy}…</p> : null}
    </div>
  );
}

function ScenariosEditor({
  mock,
  onChange,
}: {
  mock: MockEndpoint;
  onChange: (mock: MockEndpoint) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftStatus, setDraftStatus] = useState('200');
  const [draftBody, setDraftBody] = useState('{}');
  const [draftDescription, setDraftDescription] = useState('');

  async function save(scenarios: MockScenario[], defaultScenario: string | null) {
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateMock(mock.id, { scenarios, defaultScenario });
      onChange(res.data);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save scenarios');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(scenario: MockScenario) {
    setEditingId(scenario.id);
    setDraftName(scenario.name);
    setDraftStatus(String(scenario.statusCode));
    setDraftBody(JSON.stringify(scenario.body, null, 2));
    setDraftDescription(scenario.description ?? '');
    setError(null);
  }

  function startCreate() {
    setEditingId('__new__');
    setDraftName(`custom_${mock.scenarios.length + 1}`);
    setDraftStatus('200');
    setDraftBody('{\n  "ok": true\n}');
    setDraftDescription('');
    setError(null);
  }

  async function commitEdit() {
    let body: unknown;
    try {
      body = JSON.parse(draftBody);
    } catch {
      setError('Scenario body must be valid JSON');
      return;
    }
    const statusCode = Number(draftStatus);
    if (!Number.isFinite(statusCode) || statusCode < 100 || statusCode > 599) {
      setError('Status must be an HTTP code 100–599');
      return;
    }
    const name = draftName.trim().toLowerCase().replace(/\s+/g, '_');
    if (!name) {
      setError('Name is required');
      return;
    }

    if (editingId === '__new__') {
      const next: MockScenario = {
        id: `custom_${Date.now()}`,
        name,
        statusCode,
        body,
        description: draftDescription.trim() || undefined,
      };
      await save([...mock.scenarios, next], mock.defaultScenario ?? null);
      return;
    }

    const next = mock.scenarios.map((s) =>
      s.id === editingId
        ? {
            ...s,
            name,
            statusCode,
            body,
            description: draftDescription.trim() || undefined,
          }
        : s,
    );
    const previous = mock.scenarios.find((s) => s.id === editingId);
    let defaultScenario = mock.defaultScenario ?? null;
    if (defaultScenario && previous && defaultScenario === previous.name) {
      defaultScenario = name;
    }
    await save(next, defaultScenario);
  }

  async function removeScenario(id: string) {
    const target = mock.scenarios.find((s) => s.id === id);
    if (!target) return;
    if (!confirm(`Delete scenario “${target.name}”?`)) return;
    const next = mock.scenarios.filter((s) => s.id !== id);
    const defaultScenario =
      mock.defaultScenario === target.name ? null : (mock.defaultScenario ?? null);
    await save(next, defaultScenario);
  }

  return (
    <div className="panel space-y-4 p-5">
      <div>
        <h3 className="font-display text-lg font-semibold">Response scenarios</h3>
        <p className="text-xs text-[var(--color-muted)]">
          Switch canned responses with{' '}
          <code className="text-[var(--color-accent)]">X-MockFlow-Scenario: name</code> or{' '}
          <code className="text-[var(--color-accent)]">?__scenario=name</code> — unique for testing
          empty / 401 / 404 paths without redeploying.
        </p>
      </div>

      <label className="block space-y-2 text-sm">
        <span className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
          Default scenario (optional)
        </span>
        <select
          value={mock.defaultScenario ?? ''}
          onChange={(e) =>
            void save(mock.scenarios, e.target.value ? e.target.value : null)
          }
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-2"
        >
          <option value="">None (normal CRUD)</option>
          {mock.scenarios.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name} ({s.statusCode})
            </option>
          ))}
        </select>
      </label>

      <ul className="divide-y divide-[var(--color-line)] border border-[var(--color-line)]">
        {mock.scenarios.map((scenario) => (
          <li key={scenario.id} className="space-y-2 p-3 text-sm">
            {editingId === scenario.id ? (
              <ScenarioForm
                name={draftName}
                status={draftStatus}
                body={draftBody}
                description={draftDescription}
                saving={saving}
                onName={setDraftName}
                onStatus={setDraftStatus}
                onBody={setDraftBody}
                onDescription={setDraftDescription}
                onCancel={() => setEditingId(null)}
                onSave={() => void commitEdit()}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[var(--color-accent)]">{scenario.name}</span>
                  <span className="text-xs text-[var(--color-muted)]">
                    HTTP {scenario.statusCode}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-muted)]">
                  {scenario.description || 'No description'}
                </p>
                <pre className="overflow-x-auto bg-[var(--color-ink)] p-2 text-xs text-[var(--color-accent-2)]">
                  {JSON.stringify(scenario.body, null, 2)}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => startEdit(scenario)}
                    className="focus-ring text-[10px] uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void removeScenario(scenario.id)}
                    className="focus-ring text-[10px] uppercase tracking-[0.12em] text-[var(--color-danger)]"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {editingId === '__new__' ? (
        <div className="border border-[var(--color-line)] p-3">
          <ScenarioForm
            name={draftName}
            status={draftStatus}
            body={draftBody}
            description={draftDescription}
            saving={saving}
            onName={setDraftName}
            onStatus={setDraftStatus}
            onBody={setDraftBody}
            onDescription={setDraftDescription}
            onCancel={() => setEditingId(null)}
            onSave={() => void commitEdit()}
          />
        </div>
      ) : (
        <button
          type="button"
          disabled={saving || editingId !== null}
          onClick={startCreate}
          className="focus-ring border border-[var(--color-line)] px-3 py-2 text-xs uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
        >
          {saving ? 'Saving…' : 'Add scenario'}
        </button>
      )}
      {error ? <p className="text-xs text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
}

function ScenarioForm({
  name,
  status,
  body,
  description,
  saving,
  onName,
  onStatus,
  onBody,
  onDescription,
  onCancel,
  onSave,
}: {
  name: string;
  status: string;
  body: string;
  description: string;
  saving: boolean;
  onName: (v: string) => void;
  onStatus: (v: string) => void;
  onBody: (v: string) => void;
  onDescription: (v: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1 text-xs">
          <span className="text-[var(--color-muted)]">Name</span>
          <input
            value={name}
            onChange={(e) => onName(e.target.value)}
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-2 py-1.5 font-mono text-sm"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="text-[var(--color-muted)]">Status</span>
          <input
            type="number"
            min={100}
            max={599}
            value={status}
            onChange={(e) => onStatus(e.target.value)}
            className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-2 py-1.5 text-sm"
          />
        </label>
      </div>
      <label className="block space-y-1 text-xs">
        <span className="text-[var(--color-muted)]">Description</span>
        <input
          value={description}
          onChange={(e) => onDescription(e.target.value)}
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block space-y-1 text-xs">
        <span className="text-[var(--color-muted)]">Body (JSON)</span>
        <textarea
          value={body}
          onChange={(e) => onBody(e.target.value)}
          rows={6}
          className="focus-ring w-full border border-[var(--color-line)] bg-[var(--color-ink)] p-2 font-mono text-xs"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="focus-ring bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)]"
        >
          {saving ? 'Saving…' : 'Save scenario'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
