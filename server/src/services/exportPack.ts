import { schemaToOpenApi } from './schemaInference.js';
import type { MockEndpoint } from '../types/index.js';
import { env } from '../config/env.js';

export function buildSnippets(mock: MockEndpoint) {
  const base = env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const rest = `${base}/mock/${mock.slug}`;
  const gql = `${rest}/graphql`;
  const authHeader = mock.accessToken
    ? `  -H 'Authorization: Bearer ${mock.accessToken}' \\\n`
    : '';
  const authFetch = mock.accessToken
    ? `,\n  headers: { Authorization: 'Bearer ${mock.accessToken}' }`
    : '';

  return {
    curlList: `curl -s '${rest}' \\\n${authHeader}  | jq`,
    curlCreate: `curl -s '${rest}' \\\n${authHeader}  -H 'Content-Type: application/json' \\\n  -d '{"example":true}' | jq`,
    curlScenario: `curl -s '${rest}?__scenario=empty' \\\n${authHeader}  -H 'X-MockFlow-Scenario: empty' | jq`,
    fetch: `const res = await fetch('${rest}'${authFetch});\nconst data = await res.json();`,
    axios: `import axios from 'axios';\nconst { data } = await axios.get('${rest}'${
      mock.accessToken
        ? `, { headers: { Authorization: 'Bearer ${mock.accessToken}' } }`
        : ''
    });`,
    reactQuery: `import { useQuery } from '@tanstack/react-query';\n\nexport function useMockData() {\n  return useQuery({\n    queryKey: ['mock', '${mock.slug}'],\n    queryFn: async () => {\n      const res = await fetch('${rest}'${authFetch});\n      if (!res.ok) throw new Error('Mock request failed');\n      return res.json();\n    },\n  });\n}`,
    graphql: `curl -s '${gql}' \\\n${authHeader}  -H 'Content-Type: application/json' \\\n  -d '{"query":"query { items { id } meta { resourceName } }"}' | jq`,
    msw: `import { http, HttpResponse } from 'msw';\n\nexport const handlers = [\n  http.get('${rest}', () => {\n    return HttpResponse.json(${JSON.stringify(mock.sampleData, null, 2)});\n  }),\n];`,
  };
}

export function buildExportPack(mock: MockEndpoint) {
  return {
    mockflow: {
      version: 1,
      exportedAt: new Date().toISOString(),
      mock: {
        name: mock.name,
        description: mock.description,
        slug: mock.slug,
        sampleData: mock.sampleData,
        latency: mock.latency,
        methods: mock.methods,
        tags: mock.tags,
        validateRequests: mock.validateRequests,
        responseHeaders: mock.responseHeaders,
        scenarios: mock.scenarios,
        defaultScenario: mock.defaultScenario,
        // token intentionally omitted from export by default
      },
    },
    openapi: schemaToOpenApi(mock.schema),
    snippets: buildSnippets(mock),
  };
}
