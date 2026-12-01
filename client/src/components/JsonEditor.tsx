type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  rows?: number;
};

export function JsonEditor({ value, onChange, error, rows = 18 }: Props) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[var(--color-muted)]">
        <span>Sample JSON</span>
        <span className={error ? 'text-[var(--color-danger)]' : 'text-[var(--color-accent-2)]'}>
          {error ? 'invalid' : 'ready'}
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        spellCheck={false}
        className="focus-ring w-full resize-y bg-[var(--color-ink)] p-4 font-mono text-sm leading-relaxed text-[var(--color-text)] border border-[var(--color-line)] outline-none"
        placeholder='[{"id":"1","email":"dev@example.com"}]'
      />
      {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
}
