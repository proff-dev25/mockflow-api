import type { NextFunction, Request, Response } from 'express';
import { store } from '../services/store.js';
import type { LatencyLocals } from './latency.js';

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
      });
      void store.touchRequest(mockId);
    });

    next();
  };
}
