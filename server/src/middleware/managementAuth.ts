import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

/**
 * When MANAGEMENT_API_KEY is set, all /api/mocks* calls require
 * X-MockFlow-Key: <key> or Authorization: Bearer <key>.
 */
export function managementAuth(req: Request, _res: Response, next: NextFunction): void {
  const expected = env.MANAGEMENT_API_KEY;
  if (!expected) {
    next();
    return;
  }

  const headerKey = req.get('x-mockflow-key')?.trim();
  const bearer = /^Bearer\s+(.+)$/i.exec(req.get('authorization') ?? '');
  const provided = headerKey || bearer?.[1]?.trim();

  if (!provided || provided !== expected) {
    next(
      new AppError(401, 'Management API key required', {
        hint: 'Send X-MockFlow-Key or Authorization: Bearer <MANAGEMENT_API_KEY>',
      }),
    );
    return;
  }

  next();
}
