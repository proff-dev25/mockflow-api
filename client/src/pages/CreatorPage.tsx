import { Link } from 'react-router-dom';
import { creator } from '../lib/creator';

const primaryLinks = [
  { label: 'Portfolio', href: creator.links.portfolio, hint: 'Projects & work' },
  { label: 'GitHub', href: creator.links.github, hint: 'Open-source & code' },
  { label: 'LinkedIn', href: creator.links.linkedin, hint: 'Professional profile' },
  { label: 'Personal blog', href: creator.links.blog, hint: 'Notes & writing' },
  { label: 'X / Twitter', href: creator.links.x, hint: 'Updates' },
] as const;

const moreLinks = [
  { label: 'ORCID', href: creator.links.orcid },
  { label: 'Hugging Face', href: creator.links.huggingface },
  { label: 'Stack Overflow', href: creator.links.stackoverflow },
  { label: 'Credly', href: creator.links.credly },
] as const;

export function CreatorPage() {
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-10">
      <div className="space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent-2)]">
          Open-source creator
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {creator.name}
        </h1>
        <p className="text-base text-[var(--color-accent)]">{creator.title}</p>
        <p className="text-sm text-[var(--color-muted)]">{creator.location}</p>
        <p className="text-sm leading-relaxed text-[var(--color-muted)]">{creator.summary}</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="panel space-y-2 p-5">
          <h2 className="font-display text-lg font-semibold">Current role</h2>
          <p className="text-sm text-[var(--color-text)]">{creator.currentRole.title}</p>
          <p className="text-sm text-[var(--color-muted)]">
            {creator.currentRole.org} · {creator.currentRole.period}
          </p>
        </div>
        <div className="panel space-y-2 p-5">
          <h2 className="font-display text-lg font-semibold">Education</h2>
          <p className="text-sm text-[var(--color-text)]">{creator.education.degree}</p>
          <p className="text-sm text-[var(--color-muted)]">
            {creator.education.school} · {creator.education.period}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Essential links</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {primaryLinks.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="panel focus-ring block space-y-1 p-4 transition-colors hover:border-[var(--color-accent)]"
              >
                <span className="font-display text-base font-semibold text-[var(--color-accent)]">
                  {item.label}
                </span>
                <span className="block text-xs text-[var(--color-muted)]">{item.hint}</span>
                <span className="block truncate text-[11px] text-[var(--color-accent-2)]">
                  {item.href.replace(/^https?:\/\//, '')}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Also online</h2>
        <div className="flex flex-wrap gap-2">
          {moreLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              {item.label}
            </a>
          ))}
          <a
            href={`mailto:${creator.email}`}
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            Email
          </a>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Skills snapshot</h2>
        <div className="flex flex-wrap gap-2">
          {creator.skills.map((skill) => (
            <span
              key={skill}
              className="border border-[var(--color-line)] bg-[var(--color-ink)] px-3 py-1 text-xs text-[var(--color-muted)]"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold">About MockFlow</h2>
        <p className="text-sm text-[var(--color-muted)]">
          MockFlow API is an open-source project by {creator.name} — instant JSON/GraphQL mock
          servers with latency simulation, scenarios, and developer tooling for frontend teams.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={creator.resumePath}
            target="_blank"
            rel="noreferrer"
            className="focus-ring bg-[var(--color-accent)] px-4 py-2 font-display text-sm font-semibold text-[var(--color-ink)]"
          >
            Download resume (PDF)
          </a>
          <a
            href={`mailto:${creator.email}`}
            className="focus-ring border border-[var(--color-line)] px-4 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
          >
            {creator.email}
          </a>
          <Link
            to="/docs"
            className="focus-ring border border-[var(--color-line)] px-4 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
          >
            Project docs
          </Link>
        </div>
      </section>
    </div>
  );
}
