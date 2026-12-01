import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { invalidateEngine } from '../services/engineCache.js';
import { buildExportPack, buildSnippets } from '../services/exportPack.js';
import { sampleFromOpenApi } from '../services/openapiImport.js';
import { flattenSchemaPaths, schemaToOpenApi } from '../services/schemaInference.js';
import { seedCollection } from '../services/seedData.js';
import { store } from '../services/store.js';

const latencySchema = z.object({
  delayMs: z.number().min(0).max(30_000).optional(),
  errorRate: z.number().min(0).max(100).optional(),
  timeoutRate: z.number().min(0).max(100).optional(),
});

const scenarioSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(64),
  statusCode: z.number().int().min(100).max(599),
  body: z.unknown(),
  headers: z.record(z.string()).optional(),
  description: z.string().max(200).optional(),
});

const customRouteSchema = z.object({
  id: z.string().optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', '*']).default('*'),
  path: z.string().min(1).max(200),
  mode: z.enum(['static', 'collection', 'item', 'resource']).default('static'),
  resource: z.string().max(64).optional(),
  statusCode: z.number().int().min(100).max(599).optional(),
  body: z.unknown().optional(),
  description: z.string().max(200).optional(),
});

const scriptRuleSchema = z.object({
  id: z.string().optional(),
  name: z.string().max(64).optional(),
  enabled: z.boolean().optional(),
  when: z.object({
    methods: z.array(z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])).optional(),
    pathIncludes: z.string().max(120).optional(),
    pathEquals: z.string().max(200).optional(),
    queryEquals: z.record(z.string()).optional(),
    headerEquals: z.record(z.string()).optional(),
  }),
  then: z.object({
    statusCode: z.number().int().min(100).max(599),
    body: z.unknown().optional(),
    headers: z.record(z.string()).optional(),
  }),
});

const createSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  description: z.string().max(500).optional(),
  sampleData: z.unknown(),
  latency: latencySchema.optional(),
  methods: z
    .array(z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']))
    .min(1)
    .optional(),
  tags: z.array(z.string().max(32)).max(12).optional(),
  isPublic: z.boolean().optional(),
  accessToken: z.string().min(4).max(128).nullable().optional(),
  validateRequests: z.boolean().optional(),
  responseHeaders: z.record(z.string()).optional(),
  scenarios: z.array(scenarioSchema).max(20).optional(),
  defaultScenario: z.string().max(64).nullable().optional(),
  customRoutes: z.array(customRouteSchema).max(40).optional(),
  scriptRules: z.array(scriptRuleSchema).max(40).optional(),
  rateLimitMax: z.number().int().min(0).max(100_000).nullable().optional(),
});

const updateSchema = createSchema.partial().extend({
  sampleData: z.unknown().optional(),
});

function assertJson(value: unknown): asserts value is object | unknown[] | string | number | boolean | null {
  const type = typeof value;
  if (value !== null && type !== 'object' && type !== 'string' && type !== 'number' && type !== 'boolean') {
    throw new AppError(400, 'sampleData must be valid JSON');
  }
}

function publicUrls(slug: string) {
  const base = env.PUBLIC_BASE_URL.replace(/\/$/, '');
  return {
    rest: `${base}/mock/${slug}`,
    graphql: `${base}/mock/${slug}/graphql`,
    openapi: `${base}/api/mocks/by-slug/${slug}/openapi`,
    export: `${base}/api/mocks/by-slug/${slug}/export`,
    snippets: `${base}/api/mocks/by-slug/${slug}/snippets`,
    playground: `${base.replace(':4000', ':5173')}/m/${slug}`,
  };
}

function param(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export const mocksRouter = Router();

mocksRouter.get('/', async (_req, res, next) => {
  try {
    const mocks = await store.list();
    res.json({
      data: mocks.map((m) => ({
        ...m,
        urls: publicUrls(m.slug),
      })),
    });
  } catch (err) {
    next(err);
  }
});

mocksRouter.post('/', async (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    assertJson(body.sampleData);
    const mock = await store.create({
      ...body,
      sampleData: body.sampleData as never,
      scenarios: body.scenarios as never,
      customRoutes: body.customRoutes as never,
      scriptRules: body.scriptRules as never,
    });
    res.status(201).json({ data: { ...mock, urls: publicUrls(mock.slug) } });
  } catch (err) {
    next(err);
  }
});

mocksRouter.post('/from-openapi', async (req, res, next) => {
  try {
    const document = req.body?.openapi ?? req.body?.document ?? req.body;
    const imported = sampleFromOpenApi(document);
    const mock = await store.create({
      name: typeof req.body?.name === 'string' ? req.body.name : imported.name,
      description: imported.description,
      sampleData: imported.sampleData as never,
      tags: ['openapi-import'],
      customRoutes: imported.customRoutes.map((r) => ({
        id: undefined,
        ...r,
      })) as never,
    });
    res.status(201).json({
      data: { ...mock, urls: publicUrls(mock.slug) },
      meta: {
        importedRoutes: imported.customRoutes.length,
        liveRoutes: imported.meta.liveRoutes,
        staticRoutes: imported.meta.staticRoutes,
        resources: mock.resourceNames,
        note:
          imported.meta.liveRoutes > 0
            ? 'Array examples mapped to live /r/:resource CRUD; remaining ops are static stubs'
            : 'No array examples found — routes are static response stubs',
      },
    });
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/by-slug/:slug/openapi', async (req, res, next) => {
  try {
    const mock = await store.getBySlug(param(req.params.slug));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json(schemaToOpenApi(mock.schema));
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/by-slug/:slug/export', async (req, res, next) => {
  try {
    const mock = await store.getBySlug(param(req.params.slug));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json({ data: buildExportPack(mock) });
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/by-slug/:slug/snippets', async (req, res, next) => {
  try {
    const mock = await store.getBySlug(param(req.params.slug));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json({ data: buildSnippets(mock) });
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/by-slug/:slug', async (req, res, next) => {
  try {
    const mock = await store.getBySlug(param(req.params.slug));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json({
      data: {
        ...mock,
        urls: publicUrls(mock.slug),
        schemaPaths: flattenSchemaPaths(mock.schema.root),
      },
    });
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/:id', async (req, res, next) => {
  try {
    const mock = await store.getById(param(req.params.id));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json({
      data: {
        ...mock,
        urls: publicUrls(mock.slug),
        schemaPaths: flattenSchemaPaths(mock.schema.root),
      },
    });
  } catch (err) {
    next(err);
  }
});

mocksRouter.patch('/:id', async (req, res, next) => {
  try {
    const body = updateSchema.parse(req.body);
    if (body.sampleData !== undefined) assertJson(body.sampleData);
    const mock = await store.update(param(req.params.id), {
      ...body,
      sampleData: body.sampleData as never,
      scenarios: body.scenarios as never,
      customRoutes: body.customRoutes as never,
      scriptRules: body.scriptRules as never,
    });
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    if (
      body.sampleData !== undefined ||
      body.customRoutes !== undefined ||
      body.scriptRules !== undefined
    ) {
      invalidateEngine(mock.id);
    }
    res.json({ data: { ...mock, urls: publicUrls(mock.slug) } });
  } catch (err) {
    next(err);
  }
});

mocksRouter.post('/:id/clone', async (req, res, next) => {
  try {
    const mock = await store.clone(param(req.params.id));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.status(201).json({ data: { ...mock, urls: publicUrls(mock.slug) } });
  } catch (err) {
    next(err);
  }
});

mocksRouter.post('/:id/seed', async (req, res, next) => {
  try {
    const count = z.number().int().min(1).max(100).parse(Number(req.body?.count ?? 5));
    const resource =
      typeof req.body?.resource === 'string' && req.body.resource.trim()
        ? req.body.resource.trim()
        : undefined;
    const mock = await store.getById(param(req.params.id));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    let nextData;
    try {
      nextData = seedCollection(mock, count, resource);
    } catch (err) {
      throw new AppError(400, err instanceof Error ? err.message : 'Seed failed');
    }
    const updated = await store.update(mock.id, { sampleData: nextData });
    invalidateEngine(mock.id);
    res.json({ data: { ...updated!, urls: publicUrls(updated!.slug) } });
  } catch (err) {
    next(err);
  }
});

mocksRouter.post('/:id/token', async (req, res, next) => {
  try {
    const enable = z.boolean().parse(req.body?.enable ?? true);
    const mock = await store.update(param(req.params.id), {
      accessToken: enable ? nanoidToken() : null,
    });
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    res.json({ data: { ...mock, urls: publicUrls(mock.slug) } });
  } catch (err) {
    next(err);
  }
});

mocksRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = param(req.params.id);
    const removed = await store.remove(id);
    if (!removed) throw new AppError(404, 'Mock endpoint not found');
    invalidateEngine(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

mocksRouter.get('/:id/logs', async (req, res, next) => {
  try {
    const mock = await store.getById(param(req.params.id));
    if (!mock) throw new AppError(404, 'Mock endpoint not found');
    const logs = await store.listLogs(mock.id, Number(req.query.limit ?? 50));
    res.json({ data: logs });
  } catch (err) {
    next(err);
  }
});

function nanoidToken(): string {
  return `mf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
