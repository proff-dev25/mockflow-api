import { nanoid } from 'nanoid';
import type { FieldSchema, JsonObject, JsonValue, MockEndpoint } from '../types/index.js';
import { getResourceData, setResourceData } from './multiResource.js';
import { inferFieldSchema } from './schemaInference.js';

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

function seedArray(
  rows: JsonValue[],
  count: number,
  itemSchema?: FieldSchema,
): JsonValue[] {
  const n = Math.max(1, Math.min(100, count));
  const template =
    (rows[0] as JsonValue | undefined) ??
    (itemSchema?.example as JsonValue | undefined) ??
    { id: nanoid(8), name: 'seeded' };

  const extra = Array.from({ length: n }, () =>
    mutateValue(structuredClone(template), itemSchema),
  );
  return [...rows, ...extra];
}

/**
 * Appends N synthetic records cloned from the first collection item (or creates from schema sample).
 * For multi-resource mocks, pass `resource` to seed that named array (e.g. "users").
 */
export function seedCollection(
  mock: MockEndpoint,
  count: number,
  resource?: string,
): JsonValue {
  if (resource) {
    if (!mock.resourceNames.includes(resource)) {
      throw new Error(
        `Unknown resource "${resource}". Available: ${mock.resourceNames.join(', ') || '(none)'}`,
      );
    }
    const slice = getResourceData(mock.sampleData, resource);
    if (!Array.isArray(slice)) {
      throw new Error(`Resource "${resource}" is not an array collection`);
    }
    const fieldSchema =
      mock.schema.root.properties?.[resource] ?? inferFieldSchema(slice);
    const itemSchema = fieldSchema.type === 'array' ? fieldSchema.items : fieldSchema;
    const nextRows = seedArray(slice, count, itemSchema);
    return setResourceData(mock.sampleData, resource, nextRows);
  }

  if (!mock.schema.isCollection || !Array.isArray(mock.sampleData)) {
    if (mock.resourceNames.length > 0) {
      throw new Error(
        `Seeding a multi-resource mock requires a resource name (one of: ${mock.resourceNames.join(', ')})`,
      );
    }
    throw new Error('Seeding is only supported for collection mocks (JSON arrays)');
  }

  const itemSchema = mock.schema.root.items;
  return seedArray(mock.sampleData, count, itemSchema);
}
