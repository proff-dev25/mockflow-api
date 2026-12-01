import { AppError } from '../middleware/errorHandler.js';
import type { JsonObject, JsonValue } from '../types/index.js';

type OpenApiDoc = {
  openapi?: string;
  swagger?: string;
  info?: { title?: string; description?: string };
  paths?: Record<string, Record<string, unknown>>;
  components?: { schemas?: Record<string, unknown> };
};

function schemaToExample(schema: unknown, depth = 0): JsonValue {
  if (depth > 6 || !schema || typeof schema !== 'object') return null;
  const s = schema as Record<string, unknown>;

  if (s.example !== undefined) return s.example as JsonValue;
  if (Array.isArray(s.enum) && s.enum.length > 0) return s.enum[0] as JsonValue;

  if (s.$ref && typeof s.$ref === 'string') {
    return { $ref: s.$ref };
  }

  const type = s.type;
  if (type === 'array') {
    const item = schemaToExample(s.items, depth + 1);
    return [item];
  }
  if (type === 'object' || s.properties) {
    const props = (s.properties as Record<string, unknown>) ?? {};
    const out: JsonObject = {};
    for (const [key, prop] of Object.entries(props)) {
      out[key] = schemaToExample(prop, depth + 1);
    }
    if (Object.keys(out).length === 0) {
      return { id: '1' };
    }
    return out;
  }
  if (type === 'string') return 'string';
  if (type === 'number' || type === 'integer') return 1;
  if (type === 'boolean') return true;
  if (type === 'null') return null;
  return null;
}

function resolveRef(doc: OpenApiDoc, ref: string): unknown {
  if (!ref.startsWith('#/')) return null;
  const parts = ref.slice(2).split('/');
  let cur: unknown = doc;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return null;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function deepResolve(doc: OpenApiDoc, value: JsonValue, depth = 0): JsonValue {
  if (depth > 8) return value;
  if (Array.isArray(value)) {
    return value.map((v) => deepResolve(doc, v, depth + 1));
  }
  if (value && typeof value === 'object') {
    const obj = value as JsonObject;
    if (typeof obj.$ref === 'string') {
      const resolved = resolveRef(doc, obj.$ref);
      return deepResolve(doc, schemaToExample(resolved) as JsonValue, depth + 1);
    }
    const out: JsonObject = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = deepResolve(doc, v as JsonValue, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Build a MockFlow sample (+ optional custom routes) from an OpenAPI 3 / Swagger doc.
 */
export function sampleFromOpenApi(doc: unknown): {
  name: string;
  description?: string;
  sampleData: JsonValue;
  customRoutes: Array<{
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | '*';
    path: string;
    mode: 'static' | 'collection';
    statusCode: number;
    body: JsonValue;
    description?: string;
  }>;
} {
  if (!doc || typeof doc !== 'object') {
    throw new AppError(400, 'OpenAPI document must be a JSON object');
  }
  const oa = doc as OpenApiDoc;
  if (!oa.openapi && !oa.swagger) {
    throw new AppError(400, 'Not an OpenAPI/Swagger document (missing openapi/swagger field)');
  }

  const paths = oa.paths ?? {};
  const pathKeys = Object.keys(paths);
  if (pathKeys.length === 0) {
    throw new AppError(400, 'OpenAPI document has no paths');
  }

  const resources: JsonObject = {};
  const customRoutes: Array<{
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | '*';
    path: string;
    mode: 'static' | 'collection';
    statusCode: number;
    body: JsonValue;
    description?: string;
  }> = [];

  const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;

  for (const pathKey of pathKeys.slice(0, 40)) {
    const item = paths[pathKey] as Record<string, unknown>;
    for (const method of methods) {
      const op = item[method] as Record<string, unknown> | undefined;
      if (!op) continue;

      const responses = (op.responses as Record<string, unknown>) ?? {};
      const ok =
        (responses['200'] as Record<string, unknown>) ||
        (responses['201'] as Record<string, unknown>) ||
        (responses['default'] as Record<string, unknown>);
      let example: JsonValue = { ok: true, path: pathKey };

      const content = (ok?.content as Record<string, unknown>) ?? {};
      const json = (content['application/json'] as Record<string, unknown>) ?? {};
      if (json.example !== undefined) {
        example = json.example as JsonValue;
      } else if (json.examples && typeof json.examples === 'object') {
        const first = Object.values(json.examples as Record<string, { value?: unknown }>)[0];
        if (first?.value !== undefined) example = first.value as JsonValue;
      } else if (json.schema) {
        example = deepResolve(oa, schemaToExample(json.schema) as JsonValue);
      }

      const resourceGuess =
        pathKey
          .split('/')
          .filter((p) => p && !p.startsWith('{'))
          .pop() || 'items';

      if (Array.isArray(example)) {
        resources[resourceGuess] = example;
      } else if (example && typeof example === 'object' && !Array.isArray(example)) {
        const obj = example as JsonObject;
        const arrayEntry = Object.entries(obj).find(([, v]) => Array.isArray(v));
        if (arrayEntry) {
          resources[arrayEntry[0]] = arrayEntry[1];
        } else if (!resources[resourceGuess]) {
          resources[resourceGuess] = [example];
        }
      }

      customRoutes.push({
        method: method.toUpperCase() as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
        path: pathKey.replace(/\{([^}]+)\}/g, ':$1'),
        mode: 'static',
        statusCode: 200,
        body: example,
        description: typeof op.summary === 'string' ? op.summary : undefined,
      });
    }
  }

  const sampleData: JsonValue =
    Object.keys(resources).length >= 1
      ? resources
      : [{ id: '1', imported: true, note: 'Generated from OpenAPI' }];

  return {
    name: oa.info?.title?.trim() || 'Imported OpenAPI',
    description: oa.info?.description,
    sampleData,
    customRoutes: customRoutes.slice(0, 30),
  };
}
