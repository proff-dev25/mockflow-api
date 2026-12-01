import { Link } from 'react-router-dom';
import { creator } from '../lib/creator';

const primaryLinks = [
  { label: 'Portfolio', href: creator.links.portfolio, hint: 'anik-async.vercel.app' },
  { label: 'Personal blog', href: creator.links.blog, hint: 'Experiences & notes' },
  { label: 'Resume', href: creator.resumePath, hint: 'flowcv.com' },
  { label: 'LinkedIn', href: creator.links.linkedin, hint: 'Professional profile' },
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

      <section className="panel space-y-3 p-5">
        <h2 className="font-display text-xl font-semibold">Engineering philosophy</h2>
        {creator.philosophy.split('\n\n').map((para) => (
          <p key={para.slice(0, 48)} className="text-sm leading-relaxed text-[var(--color-muted)]">
            {para}
          </p>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">GitHub</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Projects live across two personal accounts:
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {creator.githubAccounts.map((account) => (
            <li key={account.href}>
              <a
                href={account.href}
                target="_blank"
                rel="noreferrer"
                className="panel focus-ring block space-y-1 p-4 transition-colors hover:border-[var(--color-accent)]"
              >
                <span className="font-display text-base font-semibold text-[var(--color-accent)]">
                  {account.handle}
                </span>
                <span className="block text-xs leading-relaxed text-[var(--color-muted)]">
                  {account.blurb}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Links</h2>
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
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">How to reach me</h2>
        <div className="flex flex-wrap gap-2">
          <a
            href={`mailto:${creator.email}`}
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            {creator.email}
          </a>
          <a
            href={`mailto:${creator.emailAlt}`}
            className="focus-ring border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            {creator.emailAlt}
          </a>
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
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Skills</h2>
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

      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold">Open-source tools</h2>
          <p className="text-sm text-[var(--color-muted)]">
            Audits, mocks, docs, commits — developer tooling for real stacks.
          </p>
        </div>
        <ul className="space-y-3">
          {creator.ossProjects.map((project) => (
            <li key={project.name} className="panel space-y-1 p-4">
              <h3 className="font-display text-base font-semibold text-[var(--color-accent)]">
                {project.name}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-muted)]">{project.blurb}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold">{creator.devtoolsLab.name}</h2>
          <p className="text-sm text-[var(--color-muted)]">{creator.devtoolsLab.note}</p>
          <a
            href={creator.devtoolsLab.hub}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-[var(--color-accent)] hover:underline"
          >
            {creator.devtoolsLab.hub.replace(/^https?:\/\//, '')}
          </a>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {creator.devtoolsLab.tools.map((tool) => (
            <li key={tool.name} className="panel space-y-1 p-4">
              <h3 className="font-display text-sm font-semibold text-[var(--color-accent)]">
                {tool.name}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--color-muted)]">{tool.blurb}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold">About MockFlow</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Open-source by {creator.name} — JSON → live REST + GraphQL mocks with chaos, scenarios, and
          a React control plane.
        </p>
        <Link
          to="/docs"
          className="focus-ring inline-block border border-[var(--color-line)] px-4 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
        >
          Project docs
        </Link>
      </section>
    </div>
  );
}
