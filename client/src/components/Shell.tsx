import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { creator } from '../lib/creator';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none absolute inset-0 grid-noise" />
      <header className="relative z-10 border-b border-[var(--color-line)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4">
          <Link to="/" className="group flex items-baseline gap-3">
            <span className="font-display text-2xl font-[800] tracking-tight text-[var(--color-text)]">
              MockFlow
            </span>
            <span className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)] group-hover:text-[var(--color-accent)] transition-colors">
              API
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `focus-ring px-3 py-2 transition-colors ${
                  isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                }`
              }
              end
            >
              Endpoints
            </NavLink>
            <NavLink
              to="/new"
              className={({ isActive }) =>
                `focus-ring px-3 py-2 transition-colors ${
                  isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                }`
              }
            >
              Create
            </NavLink>
            <NavLink
              to="/docs"
              className={({ isActive }) =>
                `focus-ring ml-1 border border-[var(--color-line)] px-3 py-2 transition-colors ${
                  isActive
                    ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                    : 'text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]'
                }`
              }
            >
              Docs
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="relative z-10 mx-auto max-w-6xl px-5 py-10">{children}</main>
      <footer className="relative z-10 border-t border-[var(--color-line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 text-xs text-[var(--color-muted)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2 max-w-xl">
              <p>Instant JSON → REST + GraphQL mock servers with network chaos controls.</p>
              <p>
                Created by{' '}
                <Link to="/creator" className="text-[var(--color-accent)] hover:underline">
                  {creator.name}
                </Link>{' '}
                — {creator.title}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
                <Link to="/creator" className="hover:text-[var(--color-accent)]">
                  About creator
                </Link>
                <a
                  href={creator.links.portfolio}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-accent)]"
                >
                  Portfolio
                </a>
                <a
                  href={creator.githubAccounts[0]?.href ?? '/creator'}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-accent)]"
                >
                  GitHub
                </a>
                <a
                  href={creator.links.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-accent)]"
                >
                  LinkedIn
                </a>
                <a
                  href={creator.links.blog}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-accent)]"
                >
                  Blog
                </a>
                <a
                  href={creator.resumePath}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--color-accent)]"
                >
                  Resume
                </a>
              </div>
            </div>
            <p className="font-mono shrink-0">v1.0.0 · MIT</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
