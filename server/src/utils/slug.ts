import { customAlphabet } from 'nanoid';

const nano = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 10);

export function createSlug(name?: string): string {
  const base = (name ?? 'mock')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);

  return `${base || 'mock'}-${nano()}`;
}
