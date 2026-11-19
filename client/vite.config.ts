import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

// The single .env lives in the repo root (shared with the server).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(import.meta.dirname, '..'), '');
  const port = Number(env.CLIENT_PORT ?? 5173);
  const apiPort = Number(env.PORT ?? 3001);

  const extraHosts: string[] = [];
  for (const value of [env.TUNNEL_URL, env.APP_URL]) {
    try {
      if (value) extraHosts.push(new URL(value).hostname);
    } catch {
      /* ignore invalid values; the server reports them at startup */
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    // Pre-bundle every dependency up front. Without this, Vite discovers new packages when a lazy page is
    // first opened, re-bundles them and tells the browser to reload — which can leave a phone or a dev
    // tunnel with a blank page ("Outdated Optimize Dep", HTTP 504).
    optimizeDeps: {
      include: [
        'react',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        'react-router-dom',
        '@tanstack/react-query',
        'react-hook-form',
        '@hookform/resolvers/zod',
        'zod',
        'recharts',
        'lucide-react',
        'sonner',
        'radix-ui',
        'cmdk',
        'class-variance-authority',
        'cn',
      ],
    },
    server: {
      // Listen on every interface so a phone on the same Wi-Fi can open http://<computer-ip>:5173
      host: true,
      port,
      strictPort: true,
      // VS Code port forwarding (dev tunnels) serves the app under *.devtunnels.ms
      allowedHosts: ['.devtunnels.ms', ...extraHosts],
      // Only this port is exposed to phones/tunnels, so every API call goes through this proxy
      // (the client always uses relative /api URLs). `xfwd` passes the real client address to the API.
      proxy: {
        '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false, xfwd: true },
      },
      // HMR is left on Vite's defaults: the websocket uses the page's own origin (and wss:// on
      // https tunnels), so it works locally, on the LAN and through a tunnel without reload loops.
    },
  };
});
