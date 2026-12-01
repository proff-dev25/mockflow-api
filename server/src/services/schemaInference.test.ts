import { describe, expect, it } from 'vitest';
import { flattenSchemaPaths, inferSchema, schemaToOpenApi } from './schemaInference.js';

describe('inferSchema', () => {
  it('infers nested object and array shapes', () => {
    const sample = {
      id: 'u_1',
      email: 'ada@lovelace.dev',
      active: true,
      roles: ['admin', 'editor'],
      profile: { age: 36, city: 'London' },
    };

    const schema = inferSchema(sample);
    expect(schema.isCollection).toBe(false);
    expect(schema.resourceName).toBe('user');
    expect(schema.root.type).toBe('object');
    expect(schema.root.properties?.roles?.type).toBe('array');
    expect(schema.root.properties?.profile?.properties?.age?.type).toBe('number');
  });

  it('treats root arrays as collections', () => {
    const schema = inferSchema([
      { id: 1, title: 'Hello', body: 'World', price: 9.99 },
      { id: 2, title: 'Second', body: 'Post' },
    ]);

    expect(schema.isCollection).toBe(true);
    expect(schema.root.type).toBe('array');
    expect(schema.root.items?.properties?.price?.nullable).toBe(true);
    expect(schema.root.items?.properties?.body?.type).toBe('string');
  });

  it('exports openapi document and flattened paths', () => {
    const schema = inferSchema([{ id: '1', name: 'Alpha' }]);
    const openapi = schemaToOpenApi(schema);
    expect(openapi.openapi).toBe('3.0.3');
    const paths = flattenSchemaPaths(schema.root);
    expect(paths.some((p) => p.path.includes('name'))).toBe(true);
  });
});
