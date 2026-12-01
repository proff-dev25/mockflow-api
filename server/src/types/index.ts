export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export type SchemaType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'object'
  | 'array'
  | 'mixed';

export interface FieldSchema {
  type: SchemaType;
  nullable?: boolean;
  properties?: Record<string, FieldSchema>;
  items?: FieldSchema;
  enum?: JsonPrimitive[];
  example?: JsonValue;
}

export interface InferredSchema {
  root: FieldSchema;
  sample: JsonValue;
  resourceName: string;
  isCollection: boolean;
}

export interface LatencyConfig {
  delayMs: number;
  errorRate: number;
  timeoutRate: number;
}

/** Named canned responses switched via header or query. */
export interface MockScenario {
  id: string;
  name: string;
  statusCode: number;
  body: JsonValue;
  headers?: Record<string, string>;
  description?: string;
}

/** Map extra paths under /mock/:slug onto static responses or CRUD. */
export interface CustomRoute {
  id: string;
  method: HttpMethod | '*';
  /** Path relative to mock root, e.g. /api/v2/users/:id */
  path: string;
  mode: 'static' | 'collection' | 'item' | 'resource';
  /** For mode=resource — which multi-resource key to use */
  resource?: string;
  statusCode?: number;
  body?: JsonValue;
  description?: string;
}

/** Safe if/then response rules (no eval). First match wins. */
export interface ScriptRule {
  id: string;
  name?: string;
  enabled: boolean;
  when: {
    methods?: HttpMethod[];
    pathIncludes?: string;
    pathEquals?: string;
    queryEquals?: Record<string, string>;
    headerEquals?: Record<string, string>;
  };
  then: {
    statusCode: number;
    body?: JsonValue;
    headers?: Record<string, string>;
  };
}

export interface MockEndpoint {
  id: string;
  name: string;
  description?: string;
  slug: string;
  schema: InferredSchema;
  sampleData: JsonValue;
  latency: LatencyConfig;
  methods: HttpMethod[];
  createdAt: Date;
  updatedAt: Date;
  requestCount: number;
  lastRequestedAt?: Date;
  tags: string[];
  isPublic: boolean;
  /** When set, mock routes require Authorization: Bearer <token> */
  accessToken?: string | null;
  /** Reject POST/PUT/PATCH bodies that don't match inferred schema */
  validateRequests: boolean;
  /** Extra headers merged into every successful mock response */
  responseHeaders: Record<string, string>;
  scenarios: MockScenario[];
  /** Scenario name applied when client omits X-MockFlow-Scenario / __scenario */
  defaultScenario?: string | null;
  /** Custom path aliases under this mock */
  customRoutes: CustomRoute[];
  /** Safe response rules evaluated before CRUD */
  scriptRules: ScriptRule[];
  /**
   * Per-mock public traffic rate limit (requests / window).
   * null/undefined = use server MOCK_RATE_LIMIT_MAX; 0 = unlimited for this mock.
   */
  rateLimitMax?: number | null;
  /** Detected multi-resource keys when sample is { users: [], posts: [] } */
  resourceNames: string[];
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface CreateMockInput {
  name?: string;
  description?: string;
  sampleData: JsonValue;
  latency?: Partial<LatencyConfig>;
  methods?: HttpMethod[];
  tags?: string[];
  isPublic?: boolean;
  accessToken?: string | null;
  validateRequests?: boolean;
  responseHeaders?: Record<string, string>;
  scenarios?: MockScenario[];
  defaultScenario?: string | null;
  customRoutes?: CustomRoute[];
  scriptRules?: ScriptRule[];
  rateLimitMax?: number | null;
}

export interface UpdateMockInput {
  name?: string;
  description?: string;
  sampleData?: JsonValue;
  latency?: Partial<LatencyConfig>;
  methods?: HttpMethod[];
  tags?: string[];
  isPublic?: boolean;
  accessToken?: string | null;
  validateRequests?: boolean;
  responseHeaders?: Record<string, string>;
  scenarios?: MockScenario[];
  defaultScenario?: string | null;
  customRoutes?: CustomRoute[];
  scriptRules?: ScriptRule[];
  rateLimitMax?: number | null;
}

export interface RequestLogEntry {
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
  /** Captured request body (for replay); omitted for GET/HEAD/DELETE when empty */
  requestBody?: JsonValue;
  /** Subset of request headers useful for replay */
  requestHeaders?: Record<string, string>;
  createdAt: Date;
}
