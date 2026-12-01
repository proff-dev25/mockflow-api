import type { NextFunction, Request, Response } from 'express';
import type { LatencyConfig } from '../types/index.js';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface LatencyLocals {
  simulatedDelayMs: number;
  errored: boolean;
  timedOut: boolean;
}

/**
 * Applies configured network chaos: fixed delay, probabilistic 500s, and soft timeouts.
 */
export function createLatencyMiddleware(getConfig: (req: Request) => LatencyConfig | null) {
  return async function latencyMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const config = getConfig(req);
    if (!config) {
      next();
      return;
    }

    // One-off override: X-MockFlow-Delay: 1500 (does not change saved mock config)
    const headerDelay = Number(req.get('x-mockflow-delay') ?? '');
    const delayMs = Math.max(
      0,
      Math.min(30_000, Number.isFinite(headerDelay) ? headerDelay : config.delayMs || 0),
    );
    const locals: LatencyLocals = {
      simulatedDelayMs: delayMs,
      errored: false,
      timedOut: false,
    };
    res.locals.latency = locals;

    if (delayMs > 0) {
      await sleep(delayMs);
    }

    // Skip random chaos when caller forces a status override
    if (req.get('x-mockflow-status')) {
      next();
      return;
    }

    const roll = Math.random() * 100;
    if (config.timeoutRate > 0 && roll < config.timeoutRate) {
      locals.timedOut = true;
      // Soft timeout: hang briefly then abort with 504
      await sleep(Math.min(2_000, delayMs || 500));
      if (!res.headersSent) {
        res.status(504).json({
          error: 'Gateway Timeout',
          message: 'Simulated timeout from MockFlow latency config',
          mock: true,
        });
      }
      return;
    }

    if (config.errorRate > 0 && roll < config.timeoutRate + config.errorRate) {
      locals.errored = true;
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Simulated failure from MockFlow latency config',
        mock: true,
      });
      return;
    }

    next();
  };
}
