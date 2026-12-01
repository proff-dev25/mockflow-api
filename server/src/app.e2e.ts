import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { store } from './services/store.js';

describe('MockFlow API e2e', () => {
  const app = createApp();

  beforeEach(async () => {
    const mocks = await store.list();
    await Promise.all(mocks.map((m) => store.remove(m.id)));
  });

  it('creates a mock and serves REST + GraphQL', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Users',
        sampleData: [
          { id: '1', email: 'a@test.com', role: 'admin' },
          { id: '2', email: 'b@test.com', role: 'user' },
        ],
        latency: { delayMs: 0, errorRate: 0, timeoutRate: 0 },
      })
      .expect(201);

    const { slug, id, urls } = create.body.data;
    expect(urls.rest).toContain(`/mock/${slug}`);

    const list = await request(app).get(`/mock/${slug}`).expect(200);
    expect(list.body).toHaveLength(2);

    const one = await request(app).get(`/mock/${slug}/1`).expect(200);
    expect(one.body.email).toBe('a@test.com');

    const created = await request(app)
      .post(`/mock/${slug}`)
      .send({ email: 'c@test.com', role: 'user' })
      .expect(201);
    expect(created.body.id).toBeTruthy();

    const gql = await request(app)
      .post(`/mock/${slug}/graphql`)
      .send({
        query: `query { items { id email role } meta { resourceName isCollection } }`,
      })
      .expect(200);

    expect(gql.body.data.meta.resourceName).toBe('users');
    expect(gql.body.data.items.length).toBeGreaterThanOrEqual(3);

    const logs = await request(app).get(`/api/mocks/${id}/logs`).expect(200);
    expect(logs.body.data.length).toBeGreaterThan(0);

    await request(app).delete(`/api/mocks/${id}`).expect(204);
    await request(app).get(`/mock/${slug}`).expect(404);
  });

  it('applies simulated error rate', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Flaky',
        sampleData: { ok: true },
        latency: { delayMs: 0, errorRate: 100, timeoutRate: 0 },
      })
      .expect(201);

    const { slug } = create.body.data;
    const res = await request(app).get(`/mock/${slug}`);
    expect(res.status).toBe(500);
    expect(res.body.mock).toBe(true);
  });

  it('supports scenarios, bearer auth, seed, and snippets', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Advanced',
        sampleData: [{ id: '1', email: 'a@test.com', role: 'admin' }],
      })
      .expect(201);

    const { id, slug } = create.body.data;

    const scenario = await request(app)
      .get(`/mock/${slug}`)
      .set('X-MockFlow-Scenario', 'unauthorized')
      .expect(401);
    expect(scenario.body.mock).toBe(true);
    expect(scenario.headers['x-mockflow-scenario']).toBe('unauthorized');

    const tok = await request(app)
      .post(`/api/mocks/${id}/token`)
      .send({ enable: true })
      .expect(200);
    const token = tok.body.data.accessToken as string;
    expect(token).toBeTruthy();

    await request(app).get(`/mock/${slug}`).expect(401);
    await request(app)
      .get(`/mock/${slug}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const seeded = await request(app)
      .post(`/api/mocks/${id}/seed`)
      .send({ count: 2 })
      .expect(200);
    expect(Array.isArray(seeded.body.data.sampleData)).toBe(true);
    expect(seeded.body.data.sampleData.length).toBe(3);

    const snippets = await request(app)
      .get(`/api/mocks/by-slug/${slug}/snippets`)
      .expect(200);
    expect(snippets.body.data.fetch).toContain(slug);

    await request(app).post(`/api/mocks/${id}/token`).send({ enable: false }).expect(200);
  });

  it('serves multi-resource /r/:name CRUD and GraphQL resource fields', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Bag',
        sampleData: {
          users: [{ id: '1', email: 'a@test.com' }],
          posts: [{ id: 'p1', title: 'Hello' }],
        },
      })
      .expect(201);

    const { slug, id } = create.body.data;
    expect(create.body.data.resourceNames).toEqual(['users', 'posts']);

    const users = await request(app).get(`/mock/${slug}/r/users`).expect(200);
    expect(users.body).toHaveLength(1);

    const created = await request(app)
      .post(`/mock/${slug}/r/users`)
      .send({ email: 'b@test.com' })
      .expect(201);
    expect(created.body.id).toBeTruthy();

    const seeded = await request(app)
      .post(`/api/mocks/${id}/seed`)
      .send({ count: 1, resource: 'posts' })
      .expect(200);
    expect(seeded.body.data.sampleData.posts.length).toBe(2);

    const gql = await request(app)
      .post(`/mock/${slug}/graphql`)
      .send({ query: `query { users { id email } posts { id title } }` })
      .expect(200);
    expect(gql.body.data.users.length).toBeGreaterThanOrEqual(2);
    expect(gql.body.data.posts.length).toBe(2);
  });

  it('matches custom routes before default CRUD', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Routed',
        sampleData: [{ id: '1', name: 'row' }],
        customRoutes: [
          {
            method: 'GET',
            path: '/api/v2/ping',
            mode: 'static',
            statusCode: 200,
            body: { pong: true },
          },
        ],
      })
      .expect(201);

    const { slug } = create.body.data;
    const res = await request(app).get(`/mock/${slug}/api/v2/ping`).expect(200);
    expect(res.body.pong).toBe(true);
    expect(res.headers['x-mockflow-custom-route']).toBe('/api/v2/ping');
  });

  it('rejects invalid writes when validateRequests is on (including /r/:name)', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Strict',
        sampleData: {
          users: [{ id: '1', email: 'a@test.com', role: 'admin' }],
        },
        validateRequests: true,
      })
      .expect(201);

    const { slug } = create.body.data;

    const bad = await request(app)
      .post(`/mock/${slug}/r/users`)
      .send({ email: 123 })
      .expect(400);
    expect(bad.body.message).toMatch(/schema validation/i);

    await request(app)
      .post(`/mock/${slug}/r/users`)
      .send({ id: '2', email: 'ok@test.com', role: 'user' })
      .expect(201);
  });

  it('imports OpenAPI into live multi-resource mocks when examples are arrays', async () => {
    const create = await request(app)
      .post('/api/mocks/from-openapi')
      .send({
        openapi: {
          openapi: '3.0.0',
          info: { title: 'Pets API' },
          paths: {
            '/pets': {
              get: {
                summary: 'List pets',
                responses: {
                  '200': {
                    description: 'ok',
                    content: {
                      'application/json': {
                        example: [{ id: '1', name: 'Milo' }],
                      },
                    },
                  },
                },
              },
              post: {
                summary: 'Create pet',
                responses: {
                  '201': {
                    description: 'created',
                    content: {
                      'application/json': {
                        example: { id: '2', name: 'Luna' },
                      },
                    },
                  },
                },
              },
            },
            '/healthz': {
              get: {
                responses: {
                  '200': {
                    description: 'ok',
                    content: {
                      'application/json': {
                        example: { status: 'up' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      })
      .expect(201);

    expect(create.body.meta.liveRoutes).toBeGreaterThan(0);
    expect(create.body.meta.resources).toContain('pets');
    expect(create.body.data.resourceNames).toContain('pets');

    const { slug } = create.body.data;
    const list = await request(app).get(`/mock/${slug}/r/pets`).expect(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body[0].name).toBe('Milo');

    const staticHit = await request(app).get(`/mock/${slug}/healthz`).expect(200);
    expect(staticHit.body.status).toBe('up');
  });

  it('stores request body and headers on logs for replay', async () => {
    const create = await request(app)
      .post('/api/mocks')
      .send({
        name: 'Replayable',
        sampleData: [{ id: '1', email: 'a@test.com' }],
      })
      .expect(201);

    const { slug, id } = create.body.data;
    await request(app)
      .post(`/mock/${slug}`)
      .set('X-MockFlow-Delay', '0')
      .set('Content-Type', 'application/json')
      .send({ email: 'replay@test.com', role: 'user' })
      .expect(201);

    const logs = await request(app).get(`/api/mocks/${id}/logs`).expect(200);
    const writeLog = logs.body.data.find((l: { method: string }) => l.method === 'POST');
    expect(writeLog).toBeTruthy();
    expect(writeLog.requestBody).toMatchObject({ email: 'replay@test.com' });
    expect(writeLog.requestHeaders?.['content-type']).toMatch(/json/i);
  });
});

describe('MockFlow management API key', () => {
  const previousKey = env.MANAGEMENT_API_KEY;

  beforeEach(async () => {
    (env as { MANAGEMENT_API_KEY: string }).MANAGEMENT_API_KEY = 'test-mgmt-key';
    const mocks = await store.list();
    await Promise.all(mocks.map((m) => store.remove(m.id)));
  });

  afterEach(() => {
    (env as { MANAGEMENT_API_KEY: string }).MANAGEMENT_API_KEY = previousKey;
  });

  it('returns 401 without key and succeeds with X-MockFlow-Key', async () => {
    const app = createApp();

    await request(app).get('/api/mocks').expect(401);

    const ok = await request(app)
      .get('/api/mocks')
      .set('X-MockFlow-Key', 'test-mgmt-key')
      .expect(200);
    expect(Array.isArray(ok.body.data)).toBe(true);

    await request(app)
      .post('/api/mocks')
      .set('X-MockFlow-Key', 'test-mgmt-key')
      .send({ name: 'Keyed', sampleData: [{ id: '1' }] })
      .expect(201);
  });
});
