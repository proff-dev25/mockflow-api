import { nanoid } from 'nanoid';
import type { FieldSchema, JsonObject, JsonValue, MockEndpoint } from '../types/index.js';

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mutateValue(value: JsonValue, field?: FieldSchema, keyHint = ''): JsonValue {
  if (Array.isArray(value)) {
    return value.map((item) => mutateValue(item, field?.items));
  }
  if (isPlainObject(value)) {
    const next: JsonObject = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'id') {
        next.id = nanoid(8);
        continue;
      }
      const childSchema = field?.properties?.[key];
      next[key] = mutateValue(child, childSchema, key);
    }
    return next;
  }
  if (typeof value === 'string') {
    const lower = keyHint.toLowerCase();
    if (lower.includes('email')) return `user_${nanoid(5)}@mockflow.dev`;
    if (lower.includes('name') || lower.includes('title')) return `${value} ${nanoid(4)}`;
    if (lower.includes('role')) return value;
    return `${value}_${nanoid(4)}`;
  }
  if (typeof value === 'number') {
    return value + Math.floor(Math.random() * 10) + 1;
  }
  return value;
}

/**
 * Appends N synthetic records cloned from the first collection item (or creates from schema sample).
 */
export function seedCollection(mock: MockEndpoint, count: number): JsonValue {
  const n = Math.max(1, Math.min(100, count));
  if (!mock.schema.isCollection || !Array.isArray(mock.sampleData)) {
    throw new Error('Seeding is only supported for collection mocks (JSON arrays)');
  }

  const template =
    (mock.sampleData[0] as JsonValue | undefined) ??
    (mock.schema.root.items?.example as JsonValue | undefined) ??
    { id: nanoid(8), name: 'seeded' };

  const itemSchema = mock.schema.root.items;
  const extra = Array.from({ length: n }, () => mutateValue(structuredClone(template), itemSchema));
  return [...mock.sampleData, ...extra];
}
