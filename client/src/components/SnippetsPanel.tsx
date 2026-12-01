import { useEffect, useState } from 'react';
import { api, type Snippets } from '../lib/api';

const TABS: Array<{ key: keyof Snippets; label: string }> = [
  { key: 'fetch', label: 'fetch' },
  { key: 'axios', label: 'axios' },
  { key: 'reactQuery', label: 'React Query' },
  { key: 'curlList', label: 'curl' },
  { key: 'curlScenario', label: 'scenario' },
  { key: 'graphql', label: 'GraphQL' },
  { key: 'msw', label: 'MSW' },
];

export function SnippetsPanel({ slug }: { slug: string }) {
  const [snippets, setSnippets] = useState<Snippets | null>(null);
  const [tab, setTab] = useState<keyof Snippets>('fetch');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSnippets(slug)
      .then((res) => setSnippets(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load snippets'));
  }, [slug]);

  if (error) return <p className="text-sm text-[var(--color-danger)]">{error}</p>;
  if (!snippets) return <p className="text-sm text-[var(--color-muted)]">Loading snippets…</p>;

  const code = snippets[tab];

  return (
    <div className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">Client snippets</h3>
          <p className="text-xs text-[var(--color-muted)]">
            Drop these into your app — swap the URL when the real API is ready.
          </p>
        </div>
        <button
          type="button"
          className="focus-ring text-xs text-[var(--color-accent)]"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`focus-ring px-2.5 py-1 text-xs uppercase tracking-[0.12em] border ${
              tab === t.key
                ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'border-[var(--color-line)] text-[var(--color-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <pre className="max-h-64 overflow-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-4 text-xs leading-relaxed text-[var(--color-accent-2)]">
        {code}
      </pre>
    </div>
  );
}
