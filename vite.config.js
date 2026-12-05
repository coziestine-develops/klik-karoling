import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // strictPort: fail instead of silently moving to 5174, which the local CORS origin would not allow.
  server: { port: 5173, strictPort: true },
});
