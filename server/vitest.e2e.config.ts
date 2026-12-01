import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.e2e.ts'],
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 30000,
    server: {
      deps: {
        inline: ['graphql', 'graphql-yoga', '@graphql-tools/schema', '@envelop/core'],
      },
    },
  },
});
