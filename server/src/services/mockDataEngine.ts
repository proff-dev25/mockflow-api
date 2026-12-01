import { nanoid } from 'nanoid';
import type { JsonObject, JsonValue } from '../types/index.js';

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

/**
 * Collection-aware CRUD against an in-memory JSON document tree.
 * Arrays at the root behave like REST collections with id-based lookup.
 */
export class MockDataEngine {
  constructor(private data: JsonValue) {}

  getData(): JsonValue {
    return clone(this.data);
  }

  setData(data: JsonValue): void {
    this.data = clone(data);
  }

  list(query: Record<string, string> = {}): JsonValue {
    if (!Array.isArray(this.data)) return clone(this.data);

    let rows = [...this.data] as JsonValue[];

    for (const [key, raw] of Object.entries(query)) {
      if (['page', 'limit', '_sort', '_order', 'q'].includes(key)) continue;
      rows = rows.filter((row) => {
        if (!isPlainObject(row)) return false;
        return String(row[key]) === raw;
      });
    }

    if (query.q) {
      const needle = query.q.toLowerCase();
      rows = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
    }

    if (query._sort && rows.every(isPlainObject)) {
      const sortKey = query._sort;
      const order = query._order?.toLowerCase() === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const left = (a as JsonObject)[sortKey];
        const right = (b as JsonObject)[sortKey];
        if (left === right) return 0;
        if (left == null) return -1 * order;
        if (right == null) return 1 * order;
        return left > right ? order : -order;
      });
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const defaultLimit = rows.length > 0 ? rows.length : 10;
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? defaultLimit)));
    const start = (page - 1) * limit;
    const slice = rows.slice(start, start + limit);

    if (query.page || query.limit) {
      return {
        data: clone(slice),
        meta: {
          total: rows.length,
          page,
          limit,
          pages: Math.ceil(rows.length / limit) || 1,
        },
      };
    }

    return clone(slice);
  }

  getById(id: string): JsonValue | undefined {
    if (!Array.isArray(this.data)) {
      if (isPlainObject(this.data) && String(this.data.id) === id) return clone(this.data);
      return undefined;
    }

    const found = this.data.find((row) => isPlainObject(row) && String(row.id) === id);
    return found === undefined ? undefined : clone(found);
  }

  create(payload: JsonValue): JsonValue {
    if (!Array.isArray(this.data)) {
      this.data = isPlainObject(payload)
        ? { ...payload, id: payload.id ?? nanoid(8) }
        : payload;
      return clone(this.data);
    }

    const record = isPlainObject(payload)
      ? { ...payload, id: payload.id ?? nanoid(8) }
      : payload;

    this.data.push(record);
    return clone(record);
  }

  update(id: string, payload: JsonValue, replace = false): JsonValue | undefined {
    if (!Array.isArray(this.data)) {
      if (!isPlainObject(this.data) || String(this.data.id) !== id) return undefined;
      this.data = replace
        ? { ...(isPlainObject(payload) ? payload : { value: payload }), id }
        : { ...this.data, ...(isPlainObject(payload) ? payload : {}), id };
      return clone(this.data);
    }

    const index = this.data.findIndex((row) => isPlainObject(row) && String(row.id) === id);
    if (index < 0) return undefined;

    const current = this.data[index];
    const next = replace
      ? { ...(isPlainObject(payload) ? payload : { value: payload }), id }
      : {
          ...(isPlainObject(current) ? current : {}),
          ...(isPlainObject(payload) ? payload : {}),
          id,
        };

    this.data[index] = next;
    return clone(next);
  }

  remove(id: string): boolean {
    if (!Array.isArray(this.data)) {
      if (isPlainObject(this.data) && String(this.data.id) === id) {
        this.data = null;
        return true;
      }
      return false;
    }

    const before = this.data.length;
    this.data = this.data.filter((row) => !(isPlainObject(row) && String(row.id) === id));
    return this.data.length < before;
  }
}
