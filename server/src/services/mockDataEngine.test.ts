import { describe, expect, it } from 'vitest';
import { MockDataEngine } from './mockDataEngine.js';

describe('MockDataEngine', () => {
  it('supports collection CRUD, filter, sort, and pagination', () => {
    const engine = new MockDataEngine([
      { id: '1', name: 'Ada', score: 90 },
      { id: '2', name: 'Grace', score: 95 },
      { id: '3', name: 'Katherine', score: 88 },
    ]);

    const created = engine.create({ name: 'Margaret', score: 92 }) as {
      id: string;
      name: string;
    };
    expect(created.id).toBeTruthy();
    expect(engine.getById(created.id)).toMatchObject({ name: 'Margaret' });

    const filtered = engine.list({ q: 'grace' }) as Array<{ name: string }>;
    expect(filtered).toHaveLength(1);
    expect(filtered[0].name).toBe('Grace');

    const page = engine.list({ page: '1', limit: '2', _sort: 'score', _order: 'desc' }) as {
      data: Array<{ name: string }>;
      meta: { total: number };
    };
    expect(page.meta.total).toBe(4);
    expect(page.data[0].name).toBe('Grace');

    engine.update('2', { score: 99 }, false);
    expect(engine.getById('2')).toMatchObject({ score: 99, name: 'Grace' });

    expect(engine.remove('1')).toBe(true);
    expect(engine.getById('1')).toBeUndefined();
  });
});
