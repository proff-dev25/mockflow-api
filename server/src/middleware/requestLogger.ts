import type { NextFunction, Request, Response } from 'express';
import { store } from '../services/store.js';
import type { JsonValue } from '../types/index.js';
import type { LatencyLocals } from './latency.js';

/** Headers worth keeping for replay (skip hop-by-hop / noisy ones). */
const REPLAY_HEADER_ALLOW = new Set([
  'authorization',
  'content-type',
  'accept',
  'x-mockflow-scenario',
  'x-mockflow-delay',
  'x-mockflow-status',
  'x-mockflow-key',
]);

function captureHeaders(req: Request): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!REPLAY_HEADER_ALLOW.has(key.toLowerCase())) continue;
    if (typeof value === 'string' && value) out[key.toLowerCase()] = value;
    else if (Array.isArray(value) && value[0]) out[key.toLowerCase()] = value[0];
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function captureBody(req: Request): JsonValue | undefined {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return undefined;
  const body = req.body as unknown;
  if (body === undefined || body === null || body === '') return undefined;
  if (typeof body === 'string' || typeof body === 'number' || typeof body === 'boolean') {
    return body;
  }
  if (typeof body === 'object') {
    try {
      return structuredClone(body) as JsonValue;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function mockRequestLogger(mockIdResolver: (req: Request) => string | undefined) {
  return function logger(req: Request, res: Response, next: NextFunction): void {
    const started = Date.now();

    res.on('finish', () => {
      const mockId = mockIdResolver(req);
      if (!mockId) return;

      const latency = (res.locals.latency ?? {}) as Partial<LatencyLocals>;
      void store.addLog({
        mockId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - started,
        simulatedDelayMs: latency.simulatedDelayMs ?? 0,
        errored: Boolean(latency.errored),
        timedOut: Boolean(latency.timedOut),
        userAgent: req.get('user-agent') ?? undefined,
        scenario:
          typeof res.locals.scenario === 'string' ? res.locals.scenario : undefined,
        requestBody: captureBody(req),
        requestHeaders: captureHeaders(req),
      });
      void store.touchRequest(mockId);
    });

    next();
  };
}
