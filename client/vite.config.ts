import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Send legacy markdown doc URLs to the in-app Docs page. */
function docsMarkdownRedirect(): Plugin {
  return {
    name: 'docs-markdown-redirect',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (/^\/docs\/.+\.md(\?|$)/i.test(url)) {
          res.statusCode = 301;
          res.setHeader('Location', '/docs');
          res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), docsMarkdownRedirect()],
  server: {
    port: 5173,
    proxy: {
      // 127.0.0.1 avoids macOS localhost IPv4/IPv6 AggregateError races
      '/api': 'http://127.0.0.1:4000',
      '/mock': 'http://127.0.0.1:4000',
      '/health': 'http://127.0.0.1:4000',
    },
  },
});
