import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MockEndpoint, RequestLogEntry } from '../types/index.js';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function memoryDataPath(): string {
  return (
    process.env.MEMORY_DATA_PATH ||
    path.resolve(__dirname, '../../data/mocks.json')
  );
}

export function shouldPersistMemory(): boolean {
  if (env.NODE_ENV === 'test') return false;
  if (!env.USE_MEMORY_STORE) return false;
  return Boolean(env.MEMORY_PERSIST);
}

type DiskShape = {
  version: 1;
  savedAt: string;
  mocks: MockEndpoint[];
  logs: RequestLogEntry[];
};

export function loadMemoryDisk(): { mocks: MockEndpoint[]; logs: RequestLogEntry[] } {
  const file = memoryDataPath();
  if (!fs.existsSync(file)) return { mocks: [], logs: [] };
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as DiskShape;
    const mocks = (parsed.mocks ?? []).map((m) => ({
      ...m,
      createdAt: new Date(m.createdAt),
      updatedAt: new Date(m.updatedAt),
      lastRequestedAt: m.lastRequestedAt ? new Date(m.lastRequestedAt) : undefined,
    }));
    const logs = (parsed.logs ?? []).map((l) => ({
      ...l,
      createdAt: new Date(l.createdAt),
    }));
    return { mocks, logs };
  } catch (err) {
    console.warn('Failed to load memory store file, starting empty:', err);
    return { mocks: [], logs: [] };
  }
}

export function saveMemoryDisk(mocks: MockEndpoint[], logs: RequestLogEntry[]): void {
  if (!shouldPersistMemory()) return;
  const file = memoryDataPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const payload: DiskShape = {
    version: 1,
    savedAt: new Date().toISOString(),
    mocks,
    logs: logs.slice(0, 500),
  };
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}
