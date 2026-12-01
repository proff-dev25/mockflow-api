import { describe, expect, it } from 'vitest';
import type { Request } from 'express';
import { matchScriptRule } from './scriptRules.js';
import type { ScriptRule } from '../types/index.js';

function fakeReq(partial: Partial<Request> & { method: string }): Request {
  return {
    query: {},
    get: () => undefined,
    ...partial,
  } as unknown as Request;
}

describe('scriptRules', () => {
  const rules: ScriptRule[] = [
    {
      id: '1',
      enabled: true,
      name: 'force-404',
      when: { pathIncludes: 'missing' },
      then: { statusCode: 404, body: { error: 'nope' } },
    },
  ];

  it('matches pathIncludes', () => {
    const hit = matchScriptRule(rules, fakeReq({ method: 'GET' }), '/items/missing');
    expect(hit?.name).toBe('force-404');
  });

  it('skips disabled / non-matching', () => {
    expect(matchScriptRule(rules, fakeReq({ method: 'GET' }), '/items/1')).toBeNull();
  });
});
