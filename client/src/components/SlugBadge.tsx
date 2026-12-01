import { useState } from 'react';

type Props = {
  slug: string;
  restUrl?: string;
  size?: 'sm' | 'lg';
};

export function SlugBadge({ slug, restUrl, size = 'sm' }: Props) {
  const [copied, setCopied] = useState<'slug' | 'url' | null>(null);

  async function copy(kind: 'slug' | 'url', value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1200);
  }

  return (
    <div className={`space-y-2 ${size === 'lg' ? '' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)]">
          Current slug
        </span>
        <code
          className={`border border-[var(--color-accent)]/40 bg-[var(--color-ink)] px-2 py-1 font-mono text-[var(--color-accent)] ${
            size === 'lg' ? 'text-sm sm:text-base' : 'text-xs'
          }`}
        >
          {slug}
        </code>
        <button
          type="button"
          onClick={() => void copy('slug', slug)}
          className="focus-ring text-[10px] uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
        >
          {copied === 'slug' ? 'Copied' : 'Copy slug'}
        </button>
      </div>
      {restUrl ? (
        <div className="flex flex-wrap items-center gap-2">
          <code className="max-w-full overflow-x-auto text-[11px] text-[var(--color-accent-2)]">
            {restUrl}
          </code>
          <button
            type="button"
            onClick={() => void copy('url', restUrl)}
            className="focus-ring text-[10px] uppercase tracking-[0.12em] text-[var(--color-muted)] hover:text-[var(--color-accent)]"
          >
            {copied === 'url' ? 'Copied' : 'Copy URL'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
