/**
 * Match Express-style patterns (/api/users/:id) against a request path.
 */
export function normalizeMockPath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') return '/';
  return '/' + trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
}

export function matchPath(
  pattern: string,
  path: string,
): Record<string, string> | null {
  const pat = normalizeMockPath(pattern);
  const req = normalizeMockPath(path);
  const patParts = pat === '/' ? [] : pat.slice(1).split('/');
  const reqParts = req === '/' ? [] : req.slice(1).split('/');

  if (patParts.length !== reqParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patParts.length; i += 1) {
    const p = patParts[i]!;
    const r = reqParts[i]!;
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(r);
      continue;
    }
    if (p !== r) return null;
  }
  return params;
}
