import { describe, expect, it } from 'vitest';
import { detectResourceNames, isMultiResource } from './multiResource.js';

describe('multiResource', () => {
  it('detects bag of arrays', () => {
    const sample = {
      users: [{ id: '1' }],
      orders: [{ id: '1' }],
    };
    expect(detectResourceNames(sample)).toEqual(['users', 'orders']);
    expect(isMultiResource(sample)).toBe(true);
  });

  it('ignores mixed objects', () => {
    expect(detectResourceNames({ id: '1', name: 'Ada' })).toEqual([]);
    expect(detectResourceNames([{ id: '1' }])).toEqual([]);
  });
});
