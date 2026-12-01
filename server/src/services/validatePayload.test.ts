import { describe, expect, it } from 'vitest';
import { inferSchema } from './schemaInference.js';
import { validateAgainstSchema } from './validatePayload.js';

describe('validateAgainstSchema', () => {
  it('flags missing and wrong-typed fields on collection items', () => {
    const schema = inferSchema([{ id: '1', email: 'a@test.com', active: true }]);
    const issues = validateAgainstSchema(
      { id: '2', email: 99 } as never,
      schema.root,
      true,
    );
    expect(issues.some((i) => i.path.includes('email'))).toBe(true);
    expect(issues.some((i) => i.path.includes('active'))).toBe(true);
  });

  it('accepts a valid item payload', () => {
    const schema = inferSchema([{ id: '1', email: 'a@test.com', active: true }]);
    const issues = validateAgainstSchema(
      { id: '2', email: 'b@test.com', active: false },
      schema.root,
      true,
    );
    expect(issues).toHaveLength(0);
  });
});
