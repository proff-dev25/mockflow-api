import { describe, expect, it } from 'vitest';
import { inferSchema } from './schemaInference.js';
import { seedCollection } from './seedData.js';
import type { MockEndpoint } from '../types/index.js';

describe('seedCollection', () => {
  it('appends synthetic rows for collections', () => {
    const sampleData = [{ id: '1', email: 'a@test.com', role: 'admin' }];
    const mock = {
      schema: inferSchema(sampleData),
      sampleData,
      resourceNames: [],
    } as unknown as MockEndpoint;

    const next = seedCollection(mock, 3) as Array<{ id: string; email: string }>;
    expect(next).toHaveLength(4);
    expect(new Set(next.map((r) => r.id)).size).toBe(4);
    expect(next.slice(1).every((r) => r.email.includes('@mockflow.dev') || r.email.includes('_'))).toBe(
      true,
    );
  });

  it('seeds a named multi-resource collection', () => {
    const sampleData = {
      users: [{ id: '1', email: 'a@test.com' }],
      posts: [{ id: 'p1', title: 'Hello' }],
    };
    const mock = {
      schema: inferSchema(sampleData),
      sampleData,
      resourceNames: ['users', 'posts'],
    } as unknown as MockEndpoint;

    const next = seedCollection(mock, 2, 'users') as {
      users: Array<{ id: string }>;
      posts: unknown[];
    };
    expect(next.users).toHaveLength(3);
    expect(next.posts).toHaveLength(1);
  });
});
