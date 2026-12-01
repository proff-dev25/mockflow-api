import { nanoid } from 'nanoid';
import { env } from '../config/env.js';
import type {
  CreateMockInput,
  CustomRoute,
  LatencyConfig,
  MockEndpoint,
  MockScenario,
  RequestLogEntry,
  ScriptRule,
  UpdateMockInput,
} from '../types/index.js';
import { detectResourceNames } from './multiResource.js';
import { inferSchema } from './schemaInference.js';
import { createSlug } from '../utils/slug.js';
import { loadMemoryDisk, saveMemoryDisk, shouldPersistMemory } from './filePersist.js';

const DEFAULT_LATENCY: LatencyConfig = {
  delayMs: 0,
  errorRate: 0,
  timeoutRate: 0,
};

function defaultScenarios(isCollection: boolean): MockScenario[] {
  return [
    {
      id: nanoid(8),
      name: 'empty',
      statusCode: 200,
      body: isCollection ? [] : null,
      description: 'Empty collection / empty payload',
    },
    {
      id: nanoid(8),
      name: 'unauthorized',
      statusCode: 401,
      body: { error: 'Unauthorized', message: 'Scenario: unauthorized', mock: true },
      description: 'Simulate missing/invalid credentials',
    },
    {
      id: nanoid(8),
      name: 'not_found',
      statusCode: 404,
      body: { error: 'Not Found', message: 'Scenario: not_found', mock: true },
      description: 'Simulate missing resource',
    },
  ];
}

function normalizeScenarios(
  scenarios: MockScenario[] | undefined,
  isCollection: boolean,
): MockScenario[] {
  if (!scenarios || scenarios.length === 0) return defaultScenarios(isCollection);
  return scenarios.map((s) => ({
    ...s,
    id: s.id || nanoid(8),
    name: s.name.trim().toLowerCase().replace(/\s+/g, '_'),
    statusCode: s.statusCode || 200,
    body: s.body ?? null,
    headers: s.headers ?? {},
  }));
}

function normalizeCustomRoutes(routes: CustomRoute[] | undefined): CustomRoute[] {
  if (!routes?.length) return [];
  return routes.map((r) => ({
    id: r.id || nanoid(8),
    method: r.method || '*',
    path: r.path.startsWith('/') ? r.path : `/${r.path}`,
    mode: r.mode || 'static',
    resource: r.resource,
    statusCode: r.statusCode ?? 200,
    body: r.body ?? null,
    description: r.description,
  }));
}

function normalizeScriptRules(rules: ScriptRule[] | undefined): ScriptRule[] {
  if (!rules?.length) return [];
  return rules.map((r) => ({
    id: r.id || nanoid(8),
    name: r.name,
    enabled: r.enabled !== false,
    when: {
      methods: r.when?.methods,
      pathIncludes: r.when?.pathIncludes,
      pathEquals: r.when?.pathEquals,
      queryEquals: r.when?.queryEquals,
      headerEquals: r.when?.headerEquals,
    },
    then: {
      statusCode: r.then?.statusCode ?? 200,
      body: r.then?.body ?? { ok: true },
      headers: r.then?.headers ?? {},
    },
  }));
}

function toMockEndpoint(doc: Record<string, unknown>): MockEndpoint {
  const sampleData = doc.sampleData as MockEndpoint['sampleData'];
  return {
    id: String(doc._id ?? doc.id),
    name: String(doc.name),
    description: doc.description ? String(doc.description) : undefined,
    slug: String(doc.slug),
    schema: doc.schema as MockEndpoint['schema'],
    sampleData,
    latency: { ...DEFAULT_LATENCY, ...(doc.latency as LatencyConfig) },
    methods: (doc.methods as MockEndpoint['methods']) ?? [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
    ],
    createdAt: new Date(doc.createdAt as string | Date),
    updatedAt: new Date(doc.updatedAt as string | Date),
    requestCount: Number(doc.requestCount ?? 0),
    lastRequestedAt: doc.lastRequestedAt
      ? new Date(doc.lastRequestedAt as string | Date)
      : undefined,
    tags: (doc.tags as string[]) ?? [],
    isPublic: Boolean(doc.isPublic ?? true),
    accessToken: (doc.accessToken as string | null | undefined) ?? null,
    validateRequests: Boolean(doc.validateRequests ?? false),
    responseHeaders: (doc.responseHeaders as Record<string, string>) ?? {},
    scenarios: normalizeScenarios(
      doc.scenarios as MockScenario[] | undefined,
      Boolean((doc.schema as MockEndpoint['schema'] | undefined)?.isCollection),
    ),
    defaultScenario: (doc.defaultScenario as string | null | undefined) ?? null,
    customRoutes: normalizeCustomRoutes(doc.customRoutes as CustomRoute[] | undefined),
    scriptRules: normalizeScriptRules(doc.scriptRules as ScriptRule[] | undefined),
    rateLimitMax:
      doc.rateLimitMax === undefined || doc.rateLimitMax === null
        ? null
        : Number(doc.rateLimitMax),
    resourceNames:
      (doc.resourceNames as string[] | undefined)?.length
        ? (doc.resourceNames as string[])
        : detectResourceNames(sampleData),
  };
}

function buildMock(input: CreateMockInput, id?: string, slug?: string): MockEndpoint {
  const now = new Date();
  const schema = inferSchema(input.sampleData);
  const sampleData = structuredClone(input.sampleData);
  return {
    id: id ?? nanoid(12),
    name: input.name?.trim() || schema.resourceName,
    description: input.description,
    slug: slug ?? createSlug(input.name || schema.resourceName),
    schema,
    sampleData,
    latency: { ...DEFAULT_LATENCY, ...input.latency },
    methods: input.methods ?? ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    createdAt: now,
    updatedAt: now,
    requestCount: 0,
    tags: input.tags ?? [],
    isPublic: input.isPublic ?? true,
    accessToken: input.accessToken ?? null,
    validateRequests: input.validateRequests ?? false,
    responseHeaders: input.responseHeaders ?? {},
    scenarios: normalizeScenarios(input.scenarios, schema.isCollection),
    defaultScenario: input.defaultScenario ?? null,
    customRoutes: normalizeCustomRoutes(input.customRoutes),
    scriptRules: normalizeScriptRules(input.scriptRules),
    rateLimitMax: input.rateLimitMax ?? null,
    resourceNames: detectResourceNames(sampleData),
  };
}

class MemoryStore {
  private mocks = new Map<string, MockEndpoint>();
  private logs: RequestLogEntry[] = [];

  constructor() {
    if (shouldPersistMemory()) {
      const disk = loadMemoryDisk();
      for (const mock of disk.mocks) this.mocks.set(mock.id, mock);
      this.logs = disk.logs;
      if (disk.mocks.length > 0) {
        console.log(`Restored ${disk.mocks.length} mock(s) from disk`);
      }
    }
  }

  private persist(): void {
    saveMemoryDisk([...this.mocks.values()], this.logs);
  }

  async create(input: CreateMockInput): Promise<MockEndpoint> {
    const mock = buildMock(input);
    this.mocks.set(mock.id, mock);
    this.persist();
    return structuredClone(mock);
  }

  async clone(id: string): Promise<MockEndpoint | null> {
    const existing = this.mocks.get(id);
    if (!existing) return null;
    const copy = buildMock(
      {
        name: `${existing.name} (copy)`,
        description: existing.description,
        sampleData: existing.sampleData,
        latency: existing.latency,
        methods: existing.methods,
        tags: [...existing.tags, 'cloned'],
        isPublic: existing.isPublic,
        accessToken: existing.accessToken,
        validateRequests: existing.validateRequests,
        responseHeaders: { ...existing.responseHeaders },
        scenarios: structuredClone(existing.scenarios),
        defaultScenario: existing.defaultScenario,
        customRoutes: structuredClone(existing.customRoutes),
        scriptRules: structuredClone(existing.scriptRules),
        rateLimitMax: existing.rateLimitMax,
      },
    );
    this.mocks.set(copy.id, copy);
    this.persist();
    return structuredClone(copy);
  }

  async list(): Promise<MockEndpoint[]> {
    return [...this.mocks.values()]
      .map((m) => structuredClone(m))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getById(id: string): Promise<MockEndpoint | null> {
    const mock = this.mocks.get(id);
    return mock ? structuredClone(mock) : null;
  }

  async getBySlug(slug: string): Promise<MockEndpoint | null> {
    const mock = [...this.mocks.values()].find((m) => m.slug === slug);
    return mock ? structuredClone(mock) : null;
  }

  async update(id: string, input: UpdateMockInput): Promise<MockEndpoint | null> {
    const existing = this.mocks.get(id);
    if (!existing) return null;

    const next: MockEndpoint = {
      ...existing,
      name: input.name?.trim() || existing.name,
      description: input.description ?? existing.description,
      sampleData:
        input.sampleData !== undefined
          ? structuredClone(input.sampleData)
          : existing.sampleData,
      schema:
        input.sampleData !== undefined
          ? inferSchema(input.sampleData)
          : existing.schema,
      latency: { ...existing.latency, ...input.latency },
      methods: input.methods ?? existing.methods,
      tags: input.tags ?? existing.tags,
      isPublic: input.isPublic ?? existing.isPublic,
      accessToken:
        input.accessToken !== undefined ? input.accessToken : existing.accessToken,
      validateRequests:
        input.validateRequests !== undefined
          ? input.validateRequests
          : existing.validateRequests,
      responseHeaders:
        input.responseHeaders !== undefined
          ? input.responseHeaders
          : existing.responseHeaders,
      scenarios:
        input.scenarios !== undefined
          ? normalizeScenarios(input.scenarios, existing.schema.isCollection)
          : existing.scenarios,
      defaultScenario:
        input.defaultScenario !== undefined
          ? input.defaultScenario
          : existing.defaultScenario,
      customRoutes:
        input.customRoutes !== undefined
          ? normalizeCustomRoutes(input.customRoutes)
          : existing.customRoutes,
      scriptRules:
        input.scriptRules !== undefined
          ? normalizeScriptRules(input.scriptRules)
          : existing.scriptRules,
      rateLimitMax:
        input.rateLimitMax !== undefined ? input.rateLimitMax : existing.rateLimitMax,
      resourceNames:
        input.sampleData !== undefined
          ? detectResourceNames(input.sampleData)
          : existing.resourceNames,
      updatedAt: new Date(),
    };

    this.mocks.set(id, next);
    this.persist();
    return structuredClone(next);
  }

  async remove(id: string): Promise<boolean> {
    const ok = this.mocks.delete(id);
    if (ok) {
      this.logs = this.logs.filter((l) => l.mockId !== id);
      this.persist();
    }
    return ok;
  }

  async touchRequest(id: string): Promise<void> {
    const mock = this.mocks.get(id);
    if (!mock) return;
    mock.requestCount += 1;
    mock.lastRequestedAt = new Date();
    this.mocks.set(id, mock);
    this.persist();
  }

  async persistData(id: string, data: MockEndpoint['sampleData']): Promise<void> {
    const mock = this.mocks.get(id);
    if (!mock) return;
    mock.sampleData = structuredClone(data);
    mock.updatedAt = new Date();
    this.mocks.set(id, mock);
    this.persist();
  }

  async addLog(entry: Omit<RequestLogEntry, 'id' | 'createdAt'>): Promise<void> {
    this.logs.unshift({
      ...entry,
      id: nanoid(10),
      createdAt: new Date(),
    });
    this.logs = this.logs.slice(0, 500);
    this.persist();
  }

  async listLogs(mockId: string, limit = 50): Promise<RequestLogEntry[]> {
    return this.logs.filter((l) => l.mockId === mockId).slice(0, limit);
  }
}

class MongoStore {
  private async models() {
    const { MockEndpointModel } = await import('../models/MockEndpoint.js');
    const { RequestLogModel } = await import('../models/RequestLog.js');
    return { MockEndpointModel, RequestLogModel };
  }

  async create(input: CreateMockInput): Promise<MockEndpoint> {
    const { MockEndpointModel } = await this.models();
    const draft = buildMock(input);
    const doc = await MockEndpointModel.create({
      name: draft.name,
      description: draft.description ?? '',
      slug: draft.slug,
      schema: draft.schema,
      sampleData: draft.sampleData,
      latency: draft.latency,
      methods: draft.methods,
      tags: draft.tags,
      isPublic: draft.isPublic,
      accessToken: draft.accessToken,
      validateRequests: draft.validateRequests,
      responseHeaders: draft.responseHeaders,
      scenarios: draft.scenarios,
      defaultScenario: draft.defaultScenario,
      customRoutes: draft.customRoutes,
      scriptRules: draft.scriptRules,
      rateLimitMax: draft.rateLimitMax,
      resourceNames: draft.resourceNames,
    });
    return toMockEndpoint(doc.toObject());
  }

  async clone(id: string): Promise<MockEndpoint | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    return this.create({
      name: `${existing.name} (copy)`,
      description: existing.description,
      sampleData: existing.sampleData,
      latency: existing.latency,
      methods: existing.methods,
      tags: [...existing.tags, 'cloned'],
      isPublic: existing.isPublic,
      accessToken: existing.accessToken,
      validateRequests: existing.validateRequests,
      responseHeaders: existing.responseHeaders,
      scenarios: existing.scenarios,
      defaultScenario: existing.defaultScenario,
      customRoutes: existing.customRoutes,
      scriptRules: existing.scriptRules,
      rateLimitMax: existing.rateLimitMax,
    });
  }

  async list(): Promise<MockEndpoint[]> {
    const { MockEndpointModel } = await this.models();
    const docs = await MockEndpointModel.find().sort({ updatedAt: -1 }).lean();
    return docs.map((d) => toMockEndpoint(d as Record<string, unknown>));
  }

  async getById(id: string): Promise<MockEndpoint | null> {
    const { MockEndpointModel } = await this.models();
    const doc = await MockEndpointModel.findById(id).lean();
    return doc ? toMockEndpoint(doc as Record<string, unknown>) : null;
  }

  async getBySlug(slug: string): Promise<MockEndpoint | null> {
    const { MockEndpointModel } = await this.models();
    const doc = await MockEndpointModel.findOne({ slug }).lean();
    return doc ? toMockEndpoint(doc as Record<string, unknown>) : null;
  }

  async update(id: string, input: UpdateMockInput): Promise<MockEndpoint | null> {
    const { MockEndpointModel } = await this.models();
    const existing = await MockEndpointModel.findById(id);
    if (!existing) return null;

    if (input.name !== undefined) existing.name = input.name.trim();
    if (input.description !== undefined) existing.description = input.description;
    if (input.sampleData !== undefined) {
      existing.sampleData = input.sampleData;
      existing.schema = inferSchema(input.sampleData);
    }
    if (input.latency) {
      existing.latency = { ...existing.toObject().latency, ...input.latency };
    }
    if (input.methods) existing.methods = input.methods;
    if (input.tags) existing.tags = input.tags;
    if (input.isPublic !== undefined) existing.isPublic = input.isPublic;
    if (input.accessToken !== undefined) existing.set('accessToken', input.accessToken);
    if (input.validateRequests !== undefined) {
      existing.set('validateRequests', input.validateRequests);
    }
    if (input.responseHeaders !== undefined) {
      existing.set('responseHeaders', input.responseHeaders);
    }
    if (input.scenarios !== undefined) {
      const isCollection = Boolean(
        (existing.toObject().schema as { isCollection?: boolean })?.isCollection,
      );
      existing.set('scenarios', normalizeScenarios(input.scenarios, isCollection));
    }
    if (input.defaultScenario !== undefined) {
      existing.set('defaultScenario', input.defaultScenario);
    }
    if (input.customRoutes !== undefined) {
      existing.set('customRoutes', normalizeCustomRoutes(input.customRoutes));
    }
    if (input.scriptRules !== undefined) {
      existing.set('scriptRules', normalizeScriptRules(input.scriptRules));
    }
    if (input.rateLimitMax !== undefined) {
      existing.set('rateLimitMax', input.rateLimitMax);
    }
    if (input.sampleData !== undefined) {
      existing.set('resourceNames', detectResourceNames(input.sampleData));
    }

    await existing.save();
    return toMockEndpoint(existing.toObject());
  }

  async remove(id: string): Promise<boolean> {
    const { MockEndpointModel, RequestLogModel } = await this.models();
    const result = await MockEndpointModel.findByIdAndDelete(id);
    if (result) {
      await RequestLogModel.deleteMany({ mockId: id });
    }
    return Boolean(result);
  }

  async touchRequest(id: string): Promise<void> {
    const { MockEndpointModel } = await this.models();
    await MockEndpointModel.findByIdAndUpdate(id, {
      $inc: { requestCount: 1 },
      $set: { lastRequestedAt: new Date() },
    });
  }

  async persistData(id: string, data: MockEndpoint['sampleData']): Promise<void> {
    const { MockEndpointModel } = await this.models();
    await MockEndpointModel.findByIdAndUpdate(id, {
      $set: { sampleData: data, updatedAt: new Date() },
    });
  }

  async addLog(entry: Omit<RequestLogEntry, 'id' | 'createdAt'>): Promise<void> {
    const { RequestLogModel } = await this.models();
    await RequestLogModel.create(entry);
  }

  async listLogs(mockId: string, limit = 50): Promise<RequestLogEntry[]> {
    const { RequestLogModel } = await this.models();
    const docs = await RequestLogModel.find({ mockId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return docs.map((d) => {
      const raw = d as Record<string, unknown>;
      return {
        id: String(d._id),
        mockId: d.mockId,
        method: d.method,
        path: d.path,
        statusCode: d.statusCode,
        durationMs: d.durationMs,
        simulatedDelayMs: d.simulatedDelayMs,
        errored: d.errored,
        timedOut: d.timedOut,
        userAgent: d.userAgent,
        scenario: raw.scenario as string | undefined,
        requestBody: raw.requestBody as RequestLogEntry['requestBody'],
        requestHeaders: raw.requestHeaders as RequestLogEntry['requestHeaders'],
        createdAt: d.createdAt as Date,
      };
    });
  }
}

export type MockStore = MemoryStore | MongoStore;

export const store: MockStore = env.USE_MEMORY_STORE ? new MemoryStore() : new MongoStore();
export const usingMemoryStore = Boolean(env.USE_MEMORY_STORE);
