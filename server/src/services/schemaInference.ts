import type {
  FieldSchema,
  InferredSchema,
  JsonObject,
  JsonPrimitive,
  JsonValue,
  SchemaType,
} from '../types/index.js';

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function inferPrimitiveType(value: JsonPrimitive): SchemaType {
  if (value === null) return 'null';
  return typeof value as SchemaType;
}

function mergeTypes(a: SchemaType, b: SchemaType): SchemaType {
  if (a === b) return a;
  if (a === 'null') return b;
  if (b === 'null') return a;
  return 'mixed';
}

function mergeFieldSchemas(a: FieldSchema, b: FieldSchema): FieldSchema {
  const type = mergeTypes(a.type, b.type);
  const nullable = Boolean(a.nullable || b.nullable || a.type === 'null' || b.type === 'null');

  const result: FieldSchema = {
    type: type === 'null' ? 'mixed' : type,
    nullable,
    example: a.example ?? b.example,
  };

  if (a.properties || b.properties) {
    const keys = new Set([
      ...Object.keys(a.properties ?? {}),
      ...Object.keys(b.properties ?? {}),
    ]);
    result.properties = {};
    for (const key of keys) {
      const left = a.properties?.[key];
      const right = b.properties?.[key];
      if (left && right) result.properties[key] = mergeFieldSchemas(left, right);
      else if (left) result.properties[key] = { ...left, nullable: true };
      else if (right) result.properties[key] = { ...right, nullable: true };
    }
    result.type = 'object';
  }

  if (a.items || b.items) {
    if (a.items && b.items) result.items = mergeFieldSchemas(a.items, b.items);
    else result.items = a.items ?? b.items;
    result.type = 'array';
  }

  const enumValues = new Set<JsonPrimitive>();
  for (const value of [...(a.enum ?? []), ...(b.enum ?? [])]) {
    enumValues.add(value);
  }
  if (enumValues.size > 0 && enumValues.size <= 12) {
    result.enum = [...enumValues];
  }

  return result;
}

export function inferFieldSchema(value: JsonValue): FieldSchema {
  if (value === null || typeof value !== 'object') {
    const type = inferPrimitiveType(value as JsonPrimitive);
    return {
      type,
      nullable: value === null,
      example: value,
      enum: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? [value]
        : undefined,
    };
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { type: 'array', items: { type: 'mixed', nullable: true }, example: value };
    }

    let items = inferFieldSchema(value[0]);
    for (let i = 1; i < value.length; i += 1) {
      items = mergeFieldSchemas(items, inferFieldSchema(value[i]));
    }

    return { type: 'array', items, example: value };
  }

  const properties: Record<string, FieldSchema> = {};
  for (const [key, child] of Object.entries(value)) {
    properties[key] = inferFieldSchema(child);
  }

  return { type: 'object', properties, example: value };
}

function guessResourceName(sample: JsonValue): string {
  if (Array.isArray(sample) && sample.length > 0 && isPlainObject(sample[0])) {
    const keys = Object.keys(sample[0]);
    if (keys.includes('email')) return 'users';
    if (keys.includes('price') || keys.includes('sku')) return 'products';
    if (keys.includes('title') && keys.includes('body')) return 'posts';
    if (keys.includes('orderId') || keys.includes('total')) return 'orders';
  }
  if (isPlainObject(sample)) {
    if ('email' in sample) return 'user';
    if ('price' in sample) return 'product';
  }
  return Array.isArray(sample) ? 'items' : 'resource';
}

export function inferSchema(sample: JsonValue): InferredSchema {
  const root = inferFieldSchema(sample);
  const isCollection = Array.isArray(sample);

  return {
    root,
    sample,
    resourceName: guessResourceName(sample),
    isCollection,
  };
}

export function schemaToOpenApi(schema: InferredSchema): Record<string, unknown> {
  const convert = (field: FieldSchema): Record<string, unknown> => {
    if (field.type === 'object') {
      return {
        type: 'object',
        nullable: field.nullable,
        properties: Object.fromEntries(
          Object.entries(field.properties ?? {}).map(([k, v]) => [k, convert(v)]),
        ),
      };
    }
    if (field.type === 'array') {
      return {
        type: 'array',
        nullable: field.nullable,
        items: field.items ? convert(field.items) : { type: 'object' },
      };
    }
    if (field.type === 'mixed') {
      return { nullable: true, example: field.example };
    }
    return {
      type: field.type === 'null' ? 'string' : field.type,
      nullable: field.nullable || field.type === 'null',
      enum: field.enum,
      example: field.example,
    };
  };

  return {
    openapi: '3.0.3',
    info: {
      title: `MockFlow — ${schema.resourceName}`,
      version: '1.0.0',
    },
    paths: {
      '/': {
        get: {
          summary: `Get ${schema.resourceName}`,
          responses: {
            '200': {
              description: 'Mock payload',
              content: {
                'application/json': {
                  schema: convert(schema.root),
                  example: schema.sample,
                },
              },
            },
          },
        },
      },
    },
  };
}

export function flattenSchemaPaths(
  field: FieldSchema,
  prefix = '$',
): Array<{ path: string; type: SchemaType; nullable?: boolean }> {
  if (field.type === 'object' && field.properties) {
    return Object.entries(field.properties).flatMap(([key, child]) =>
      flattenSchemaPaths(child, `${prefix}.${key}`),
    );
  }
  if (field.type === 'array' && field.items) {
    return flattenSchemaPaths(field.items, `${prefix}[]`);
  }
  return [{ path: prefix, type: field.type, nullable: field.nullable }];
}
