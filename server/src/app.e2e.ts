import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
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
});
