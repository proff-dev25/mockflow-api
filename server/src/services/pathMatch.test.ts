import { describe, expect, it } from 'vitest';
import { matchPath, normalizeMockPath } from './pathMatch.js';

describe('pathMatch', () => {
  it('matches params', () => {
    expect(matchPath('/api/users/:id', '/api/users/42')).toEqual({ id: '42' });
    expect(matchPath('/api/users/:id', '/api/users')).toBeNull();
  });

  it('normalizes slashes', () => {
    expect(normalizeMockPath('api/users/')).toBe('/api/users');
    expect(normalizeMockPath('/')).toBe('/');
  });
});
