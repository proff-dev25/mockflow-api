import { Router, type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { graphql, type ExecutionResult } from 'graphql';
import { env } from '../config/env.js';
import { buildGraphQLSchema } from '../graphql/buildSchema.js';
import { AppError } from '../middleware/errorHandler.js';
import { createLatencyMiddleware } from '../middleware/latency.js';
import { mockRequestLogger } from '../middleware/requestLogger.js';
import { getEngine, invalidateEngine } from '../services/engineCache.js';
import { getResourceData, setResourceData } from '../services/multiResource.js';
import { matchPath, normalizeMockPath } from '../services/pathMatch.js';
import { inferFieldSchema } from '../services/schemaInference.js';
import { matchScriptRule } from '../services/scriptRules.js';
import { store } from '../services/store.js';
import { validateAgainstSchema } from '../services/validatePayload.js';
import type {
  CustomRoute,
  FieldSchema,
  HttpMethod,
  JsonValue,
  MockEndpoint,
  MockScenario,
} from '../types/index.js';

function param(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function applyResponseHeaders(res: Response, mock: MockEndpoint, extra?: Record<string, string>) {
  for (const [key, value] of Object.entries(mock.responseHeaders ?? {})) {
    res.setHeader(key, value);
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      res.setHeader(key, value);
    }
  }
  res.setHeader('X-MockFlow-Slug', mock.slug);
  res.setHeader('X-MockFlow-Resource', mock.schema.resourceName);
}

function resolveScenario(req: Request, mock: MockEndpoint): MockScenario | null {
  const header = req.get('x-mockflow-scenario')?.trim().toLowerCase();
  const query =
    typeof req.query.__scenario === 'string'
      ? req.query.__scenario.trim().toLowerCase()
      : undefined;
  const name = header || query || mock.defaultScenario?.trim().toLowerCase() || '';
  if (!name) return null;
  return mock.scenarios.find((s) => s.name === name) ?? null;
}

function assertBearerAuth(req: Request, mock: MockEndpoint): void {
  if (!mock.accessToken) return;
  const header = req.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match || match[1] !== mock.accessToken) {
    throw new AppError(401, 'Missing or invalid Bearer token for this mock', {
      hint: 'Send Authorization: Bearer <token> from the mock detail page',
    });
  }
}

function relativePath(req: Request): string {
  const base = `/mock/${param(req.params.slug)}`;
  const full = req.path.startsWith(base) ? req.path.slice(base.length) : req.path;
  // When mounted at /mock/:slug, req.path is relative to mount
  const raw = req.path || '/';
  return normalizeMockPath(raw === '' ? '/' : raw);
}

async function loadMock(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const mock = await store.getBySlug(param(req.params.slug));
    if (!mock || !mock.isPublic) {
      next(new AppError(404, 'Mock endpoint not found'));
      return;
    }
    req.mockEndpoint = mock;
    next();
  } catch (err) {
    next(err);
  }
}

declare global {
  namespace Express {
    interface Request {
      mockEndpoint?: MockEndpoint;
    }
  }
}

const mockLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: (req) => {
    const mock = req.mockEndpoint;
    if (!mock) return env.MOCK_RATE_LIMIT_MAX;
    if (mock.rateLimitMax === 0) return Number.MAX_SAFE_INTEGER;
    if (typeof mock.rateLimitMax === 'number' && mock.rateLimitMax > 0) {
      return mock.rateLimitMax;
    }
    return env.MOCK_RATE_LIMIT_MAX;
  },
  keyGenerator: (req) => `mock:${param(req.params.slug)}:${req.ip}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Rate limit exceeded for this mock endpoint',
  },
});

export const serveMockRouter = Router({ mergeParams: true });

serveMockRouter.use(loadMock);
serveMockRouter.use(mockLimiter);
serveMockRouter.use(mockRequestLogger((req) => req.mockEndpoint?.id));
serveMockRouter.use(createLatencyMiddleware((req) => req.mockEndpoint?.latency ?? null));

async function persistEngine(
  mock: MockEndpoint,
  engine: ReturnType<typeof getEngine>,
  resource?: string,
): Promise<void> {
  if (resource) {
    const next = setResourceData(mock.sampleData, resource, engine.getData());
    await store.persistData(mock.id, next);
    invalidateEngine(mock.id);
  } else {
    await store.persistData(mock.id, engine.getData());
  }
}

function queryObject(req: Request): Record<string, string> {
  return Object.fromEntries(
    Object.entries(req.query)
      .filter(([k]) => k !== '__scenario')
      .map(([k, v]) => [k, String(Array.isArray(v) ? v[0] : v ?? '')]),
  );
}

async function runCrud(
  req: Request,
  res: Response,
  mock: MockEndpoint,
  opts: { resource?: string; itemId?: string },
): Promise<void> {
  const method = req.method.toUpperCase();
  const httpMethod = method as HttpMethod;
  const engine = getEngine(mock, opts.resource);
  const itemId = opts.itemId ?? '';
  const query = queryObject(req);

  if (
    mock.validateRequests &&
    (httpMethod === 'POST' || httpMethod === 'PUT' || httpMethod === 'PATCH')
  ) {
    let root: FieldSchema = mock.schema.root;
    let isCollection = mock.schema.isCollection;

    if (opts.resource) {
      const resourceField = mock.schema.root.properties?.[opts.resource];
      if (resourceField) {
        root = resourceField;
        isCollection = resourceField.type === 'array';
      } else {
        const slice = getResourceData(mock.sampleData, opts.resource);
        root = inferFieldSchema(slice ?? []);
        isCollection = Array.isArray(slice);
      }
    }

    const issues = validateAgainstSchema(
      (req.body ?? null) as JsonValue,
      root,
      isCollection,
    );
    if (issues.length > 0) {
      throw new AppError(400, 'Request body failed schema validation', { issues });
    }
  }

  let status = 200;
  let payload: unknown;

  if (!itemId) {
    switch (httpMethod) {
      case 'GET':
        payload = engine.list(query);
        break;
      case 'POST':
        payload = engine.create(req.body ?? {});
        status = 201;
        break;
      case 'PUT':
      case 'PATCH':
        engine.setData(req.body ?? {});
        payload = engine.getData();
        break;
      case 'DELETE':
        engine.setData(Array.isArray(engine.getData()) ? [] : null);
        status = 204;
        payload = null;
        break;
      default:
        throw new AppError(405, `Unsupported method ${method}`);
    }
  } else {
    switch (httpMethod) {
      case 'GET': {
        const item = engine.getById(itemId);
        if (item === undefined) throw new AppError(404, `Item ${itemId} not found`);
        payload = item;
        break;
      }
      case 'PUT':
      case 'PATCH': {
        const updated = engine.update(itemId, req.body ?? {}, httpMethod === 'PUT');
        if (updated === undefined) throw new AppError(404, `Item ${itemId} not found`);
        payload = updated;
        break;
      }
      case 'DELETE': {
        const removed = engine.remove(itemId);
        if (!removed) throw new AppError(404, `Item ${itemId} not found`);
        status = 204;
        payload = null;
        break;
      }
      case 'POST':
        throw new AppError(405, 'POST to /:id is not supported; POST to collection root');
      default:
        throw new AppError(405, `Unsupported method ${method}`);
    }
  }

  await persistEngine(mock, engine, opts.resource);
  applyResponseHeaders(res, mock);
  if (opts.resource) res.setHeader('X-MockFlow-Resource', opts.resource);

  const forced = Number(req.get('x-mockflow-status') ?? '');
  if (Number.isFinite(forced) && forced >= 100 && forced <= 599) {
    status = forced;
    res.setHeader('X-MockFlow-Status-Forced', String(forced));
  }

  if (status === 204) {
    res.status(204).send();
    return;
  }
  res.status(status).json(payload);
}

function findCustomRoute(
  mock: MockEndpoint,
  method: string,
  path: string,
): { route: CustomRoute; params: Record<string, string> } | null {
  for (const route of mock.customRoutes ?? []) {
    if (route.method !== '*' && route.method !== method) continue;
    const params = matchPath(route.path, path);
    if (params) return { route, params };
  }
  return null;
}

serveMockRouter.all('/graphql', async (req, res, next) => {
  try {
    const mock = req.mockEndpoint!;

    const scenario = resolveScenario(req, mock);
    if (scenario) {
      res.locals.scenario = scenario.name;
      applyResponseHeaders(res, mock, scenario.headers);
      res.setHeader('X-MockFlow-Scenario', scenario.name);
      res.status(scenario.statusCode).json(scenario.body);
      return;
    }

    assertBearerAuth(req, mock);

    const engine = getEngine(mock);
    const schema = buildGraphQLSchema(mock, engine);

    let query: string | undefined;
    let variables: Record<string, unknown> | undefined;
    let operationName: string | undefined;

    if (req.method === 'GET') {
      query = typeof req.query.query === 'string' ? req.query.query : undefined;
      operationName =
        typeof req.query.operationName === 'string' ? req.query.operationName : undefined;
      if (typeof req.query.variables === 'string') {
        variables = JSON.parse(req.query.variables) as Record<string, unknown>;
      }
    } else if (req.method === 'POST') {
      query = req.body?.query;
      variables = req.body?.variables;
      operationName = req.body?.operationName;
    } else {
      throw new AppError(405, 'GraphQL endpoint accepts GET or POST');
    }

    if (!query) {
      throw new AppError(400, 'GraphQL query is required');
    }

    const result: ExecutionResult = await graphql({
      schema,
      source: query,
      variableValues: variables,
      operationName,
    });

    await store.persistData(mock.id, engine.getData());
    // Multi-resource engines share mock id prefixes — drop cache so /r/:name stays fresh
    invalidateEngine(mock.id);
    applyResponseHeaders(res, mock);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

async function handleResource(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const mock = req.mockEndpoint!;
    const method = req.method.toUpperCase();
    if (method === 'OPTIONS') {
      applyResponseHeaders(res, mock);
      res.status(204).send();
      return;
    }

    const scenario = resolveScenario(req, mock);
    if (scenario) {
      res.locals.scenario = scenario.name;
      applyResponseHeaders(res, mock, scenario.headers);
      res.setHeader('X-MockFlow-Scenario', scenario.name);
      res.status(scenario.statusCode).json(scenario.body);
      return;
    }

    assertBearerAuth(req, mock);

    const resource = param(req.params.resource);
    if (!mock.resourceNames.includes(resource)) {
      throw new AppError(404, `Unknown resource "${resource}"`, {
        available: mock.resourceNames,
        hint: 'Use a multi-resource sample like { "users": [], "posts": [] }',
      });
    }

    if (!mock.methods.includes(method as HttpMethod)) {
      throw new AppError(405, `Method ${method} is not enabled for this mock`);
    }

    await runCrud(req, res, mock, {
      resource,
      itemId: param(req.params.itemId) || undefined,
    });
  } catch (err) {
    next(err);
  }
}

/** Multi-resource: /r/:resource and /r/:resource/:itemId */
serveMockRouter.all('/r/:resource', handleResource);
serveMockRouter.all('/r/:resource/:itemId', handleResource);

async function handleRest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const mock = req.mockEndpoint!;
    const method = req.method.toUpperCase();
    const path = relativePath(req);

    if (method === 'OPTIONS') {
      applyResponseHeaders(res, mock);
      res.status(204).send();
      return;
    }

    const scenario = resolveScenario(req, mock);
    if (scenario) {
      res.locals.scenario = scenario.name;
      applyResponseHeaders(res, mock, scenario.headers);
      res.setHeader('X-MockFlow-Scenario', scenario.name);
      res.status(scenario.statusCode).json(scenario.body);
      return;
    }

    assertBearerAuth(req, mock);

    // Script rules (safe if/then) — before CRUD
    const rule = matchScriptRule(mock.scriptRules, req, path);
    if (rule) {
      applyResponseHeaders(res, mock, rule.then.headers);
      res.setHeader('X-MockFlow-Script', rule.name || rule.id);
      res.status(rule.then.statusCode).json(rule.then.body ?? null);
      return;
    }

    // Custom route map
    const matched = findCustomRoute(mock, method, path);
    if (matched) {
      const { route, params } = matched;
      res.setHeader('X-MockFlow-Custom-Route', route.path);
      if (route.mode === 'static') {
        applyResponseHeaders(res, mock);
        res.status(route.statusCode ?? 200).json(route.body ?? null);
        return;
      }
      if (route.mode === 'resource' && route.resource) {
        await runCrud(req, res, mock, {
          resource: route.resource,
          itemId: params.id || params.itemId,
        });
        return;
      }
      if (route.mode === 'collection') {
        await runCrud(req, res, mock, {});
        return;
      }
      if (route.mode === 'item') {
        await runCrud(req, res, mock, {
          itemId: params.id || params.itemId || Object.values(params)[0],
        });
        return;
      }
    }

    // Default REST: / and /:itemId only (ignore deeper unknown paths)
    const parts = path === '/' ? [] : path.slice(1).split('/');
    if (parts.length > 1) {
      throw new AppError(404, `No route for ${method} ${path}`, {
        hint: 'Add a custom route, use /r/:resource for multi-resource mocks, or call / or /:id',
        resources: mock.resourceNames,
        customRoutes: (mock.customRoutes ?? []).map((r) => `${r.method} ${r.path}`),
      });
    }

    if (!mock.methods.includes(method as HttpMethod)) {
      throw new AppError(405, `Method ${method} is not enabled for this mock`);
    }

    // Multi-resource root GET returns the bag of collections
    if (
      parts.length === 0 &&
      method === 'GET' &&
      mock.resourceNames.length > 0 &&
      !Array.isArray(mock.sampleData)
    ) {
      applyResponseHeaders(res, mock);
      res.status(200).json({
        resources: mock.resourceNames,
        data: mock.sampleData,
        urls: Object.fromEntries(
          mock.resourceNames.map((name) => [
            name,
            `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/mock/${mock.slug}/r/${name}`,
          ]),
        ),
      });
      return;
    }

    await runCrud(req, res, mock, { itemId: parts[0] });
  } catch (err) {
    next(err);
  }
}

// Catch-all: /, /:id, and custom paths like /api/v2/users/:id
serveMockRouter.use(handleRest);
