import type { JsonObject, JsonValue } from '../types/index.js';

/**
 * Multi-resource mocks: sample JSON shaped like
 * `{ "users": [...], "posts": [...] }` → /mock/:slug/r/users , /r/posts
 */
export function detectResourceNames(sample: JsonValue): string[] {
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) {
    return [];
  }
  const obj = sample as JsonObject;
  const keys = Object.keys(obj);
  if (keys.length === 0) return [];

  const arrayKeys = keys.filter((k) => Array.isArray(obj[k]));
  // Require every top-level value to be an array (pure multi-collection bag)
  if (arrayKeys.length === keys.length && arrayKeys.length >= 1) {
    return arrayKeys;
  }

  return [];
}

export function isMultiResource(sample: JsonValue): boolean {
  return detectResourceNames(sample).length >= 1;
}

export function getResourceData(sample: JsonValue, resource: string): JsonValue | undefined {
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) return undefined;
  if (!(resource in (sample as JsonObject))) return undefined;
  return (sample as JsonObject)[resource];
}

export function setResourceData(
  sample: JsonValue,
  resource: string,
  data: JsonValue,
): JsonValue {
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) {
    return { [resource]: data };
  }
  return { ...(sample as JsonObject), [resource]: structuredClone(data) };
}
