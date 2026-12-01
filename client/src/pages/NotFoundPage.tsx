import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="animate-rise space-y-4 py-16 text-center">
      <h1 className="font-display text-3xl font-bold">Page not found</h1>
      <p className="text-sm text-[var(--color-muted)]">
        That URL isn’t a MockFlow screen. Use the UI on port 5173 while developing.
      </p>
      <Link
        to="/"
        className="inline-block bg-[var(--color-accent)] px-4 py-2 font-display text-sm font-semibold text-[var(--color-ink)]"
      >
        Back to Endpoints
      </Link>
    </div>
  );
}
