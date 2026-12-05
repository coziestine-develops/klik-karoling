// Bundles the app for Node (server build, browser styled-components) so tests can mount it in jsdom.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
await build({
  root, configFile: false, plugins: [react()], logLevel: 'warn',
  resolve: { alias: { 'styled-components': path.join(root, 'node_modules/styled-components/dist/styled-components.browser.esm.js') } },
  build: {
    ssr: path.join(root, 'tests/frontend/entry.jsx'),
    outDir: path.join(root, 'tests/frontend/.build'),
    emptyOutDir: true,
    rollupOptions: { output: { format: 'es', entryFileNames: 'entry.mjs' } },
  },
});
