import { MockDataEngine } from './mockDataEngine.js';
import { getResourceData } from './multiResource.js';
import type { MockEndpoint } from '../types/index.js';

const engines = new Map<string, MockDataEngine>();

function key(mockId: string, resource?: string): string {
  return resource ? `${mockId}::${resource}` : mockId;
}

export function getEngine(mock: MockEndpoint, resource?: string): MockDataEngine {
  const cacheKey = key(mock.id, resource);
  const cached = engines.get(cacheKey);
  if (cached) return cached;

  let data = mock.sampleData;
  if (resource) {
    const slice = getResourceData(mock.sampleData, resource);
    if (slice === undefined) {
      throw new Error(`Unknown resource "${resource}" on mock ${mock.slug}`);
    }
    data = slice;
  }

  const engine = new MockDataEngine(structuredClone(data));
  engines.set(cacheKey, engine);
  return engine;
}

export function invalidateEngine(mockId: string): void {
  for (const k of [...engines.keys()]) {
    if (k === mockId || k.startsWith(`${mockId}::`)) {
      engines.delete(k);
    }
  }
}
