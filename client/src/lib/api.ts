import { managementHeaders } from './managementKey';

export type LatencyConfig = {
  delayMs: number;
  errorRate: number;
  timeoutRate: number;
};

export type MockScenario = {
  id: string;
  name: string;
  statusCode: number;
  body: unknown;
  headers?: Record<string, string>;
  description?: string;
};

export type CustomRoute = {
  id?: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | '*';
  path: string;
  mode: 'static' | 'collection' | 'item' | 'resource';
  resource?: string;
  statusCode?: number;
  body?: unknown;
  description?: string;
};

export type ScriptRule = {
  id?: string;
  name?: string;
  enabled: boolean;
  when: {
    methods?: string[];
    pathIncludes?: string;
    pathEquals?: string;
    queryEquals?: Record<string, string>;
    headerEquals?: Record<string, string>;
  };
  then: {
    statusCode: number;
    body?: unknown;
    headers?: Record<string, string>;
  };
};

export type MockEndpoint = {
  id: string;
  name: string;
  description?: string;
  slug: string;
  schema: {
    root: unknown;
    sample: unknown;
    resourceName: string;
    isCollection: boolean;
  };
  sampleData: unknown;
  latency: LatencyConfig;
  methods: string[];
  createdAt: string;
  updatedAt: string;
  requestCount: number;
  lastRequestedAt?: string;
  tags: string[];
  isPublic: boolean;
  accessToken?: string | null;
  validateRequests: boolean;
  responseHeaders: Record<string, string>;
  scenarios: MockScenario[];
  defaultScenario?: string | null;
  customRoutes?: CustomRoute[];
  scriptRules?: ScriptRule[];
  rateLimitMax?: number | null;
  resourceNames?: string[];
  urls?: {
    rest: string;
    graphql: string;
    openapi: string;
    export?: string;
    snippets?: string;
    playground: string;
  };
  schemaPaths?: Array<{ path: string; type: string; nullable?: boolean }>;
};

export type RequestLog = {
  id: string;
  mockId: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  simulatedDelayMs: number;
  errored: boolean;
  timedOut: boolean;
  userAgent?: string;
  scenario?: string;
  requestBody?: unknown;
  requestHeaders?: Record<string, string>;
  createdAt: string;
};

export type Snippets = {
  curlList: string;
  curlCreate: string;
  curlScenario: string;
  fetch: string;
  axios: string;
  reactQuery: string;
  graphql: string;
  msw: string;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request<T>(path: string, init?: RequestInit, retries = 1): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      const res = await fetch(path, {
        headers: {
          'Content-Type': 'application/json',
          ...managementHeaders(),
          ...(init?.headers ?? {}),
        },
        ...init,
      });

      if (!res.ok) {
        let message = res.statusText;
        try {
          const body = await res.json();
          message = body.message || body.error || message;
        } catch {
          /* ignore */
        }
        throw new Error(message);
      }

      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries - 1) await sleep(250 * (attempt + 1));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed');
}

export const api = {
  listMocks: () => request<{ data: MockEndpoint[] }>('/api/mocks', undefined, 8),
  getMock: (id: string) => request<{ data: MockEndpoint }>(`/api/mocks/${id}`),
  getBySlug: (slug: string) =>
    request<{ data: MockEndpoint }>(`/api/mocks/by-slug/${slug}`),
  createMock: (body: unknown) =>
    request<{ data: MockEndpoint }>('/api/mocks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateMock: (id: string, body: unknown) =>
    request<{ data: MockEndpoint }>(`/api/mocks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteMock: (id: string) =>
    request<void>(`/api/mocks/${id}`, { method: 'DELETE' }),
  getLogs: (id: string) =>
    request<{ data: RequestLog[] }>(`/api/mocks/${id}/logs`),
  cloneMock: (id: string) =>
    request<{ data: MockEndpoint }>(`/api/mocks/${id}/clone`, { method: 'POST' }),
  seedMock: (id: string, count: number, resource?: string) =>
    request<{ data: MockEndpoint }>(`/api/mocks/${id}/seed`, {
      method: 'POST',
      body: JSON.stringify({ count, ...(resource ? { resource } : {}) }),
    }),
  setToken: (id: string, enable: boolean) =>
    request<{ data: MockEndpoint }>(`/api/mocks/${id}/token`, {
      method: 'POST',
      body: JSON.stringify({ enable }),
    }),
  getSnippets: (slug: string) =>
    request<{ data: Snippets }>(`/api/mocks/by-slug/${slug}/snippets`),
  getExport: (slug: string) =>
    request<{ data: unknown }>(`/api/mocks/by-slug/${slug}/export`),
  createFromOpenApi: (openapi: unknown, name?: string) =>
    request<{ data: MockEndpoint; meta?: { importedRoutes: number; resources: string[] } }>(
      '/api/mocks/from-openapi',
      {
        method: 'POST',
        body: JSON.stringify({ openapi, name }),
      },
    ),
};
