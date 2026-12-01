import type { Request } from 'express';
import type { ScriptRule } from '../types/index.js';
import { normalizeMockPath } from './pathMatch.js';

export function matchScriptRule(
  rules: ScriptRule[] | undefined,
  req: Request,
  relativePath: string,
): ScriptRule | null {
  if (!rules?.length) return null;
  const path = normalizeMockPath(relativePath);
  const method = req.method.toUpperCase();

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const { when } = rule;
    if (when.methods?.length && !when.methods.map((m) => m.toUpperCase()).includes(method as never)) {
      continue;
    }
    if (when.pathEquals && normalizeMockPath(when.pathEquals) !== path) continue;
    if (when.pathIncludes && !path.includes(when.pathIncludes)) continue;

    if (when.queryEquals) {
      let ok = true;
      for (const [k, v] of Object.entries(when.queryEquals)) {
        const raw = req.query[k];
        const actual = Array.isArray(raw) ? raw[0] : raw;
        if (String(actual ?? '') !== String(v)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }

    if (when.headerEquals) {
      let ok = true;
      for (const [k, v] of Object.entries(when.headerEquals)) {
        if ((req.get(k) ?? '') !== v) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }

    return rule;
  }

  return null;
}
