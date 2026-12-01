import type { FieldSchema, JsonObject, JsonValue } from '../types/index.js';

export interface ValidationIssue {
  path: string;
  message: string;
}

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateField(
  value: unknown,
  schema: FieldSchema,
  path: string,
  issues: ValidationIssue[],
): void {
  if (value === null || value === undefined) {
    if (!schema.nullable && schema.type !== 'null') {
      issues.push({ path, message: 'Expected a value (not null/undefined)' });
    }
    return;
  }

  switch (schema.type) {
    case 'string':
      if (typeof value !== 'string') issues.push({ path, message: 'Expected string' });
      break;
    case 'number':
      if (typeof value !== 'number' || Number.isNaN(value)) {
        issues.push({ path, message: 'Expected number' });
      }
      break;
    case 'boolean':
      if (typeof value !== 'boolean') issues.push({ path, message: 'Expected boolean' });
      break;
    case 'array':
      if (!Array.isArray(value)) {
        issues.push({ path, message: 'Expected array' });
        break;
      }
      if (schema.items) {
        value.forEach((item, index) =>
          validateField(item, schema.items!, `${path}[${index}]`, issues),
        );
      }
      break;
    case 'object':
      if (!isPlainObject(value)) {
        issues.push({ path, message: 'Expected object' });
        break;
      }
      for (const [key, child] of Object.entries(schema.properties ?? {})) {
        if (!(key in value) && !child.nullable) {
          issues.push({ path: `${path}.${key}`, message: 'Missing required field' });
        } else if (key in value) {
          validateField(value[key], child, `${path}.${key}`, issues);
        }
      }
      break;
    case 'mixed':
    case 'null':
      break;
    default:
      break;
  }
}

/**
 * Validates a write payload against the item schema (collection item or document root).
 */
export function validateAgainstSchema(
  payload: JsonValue,
  root: FieldSchema,
  isCollection: boolean,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const target = isCollection && root.type === 'array' && root.items ? root.items : root;
  validateField(payload, target, '$', issues);
  return issues;
}
