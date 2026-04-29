import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { nodeResolve } from '@rollup/plugin-node-resolve';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    global: 'globalThis',
    __APP_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  optimizeDeps: {
    include: ['mapbox-gl', 'react-map-gl'],
    esbuildOptions: {
      target: 'esnext'
    }
  },
  build: {
    rollupOptions: {
      plugins: [nodeResolve({ browser: true })],
      onwarn(warning, warn) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
        warn(warning);
      }
    },
    commonjsOptions: {
      include: [/mapbox-gl/, /react-map-gl/, /node_modules/]
    }
  },
  server: {
    host: "::",
    port: 8080,
    // HMR works correctly when browsing the dev server from another machine
    hmr: {
      clientPort: Number(process.env.VITE_HMR_CLIENT_PORT) || 8080,
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
        onError: (err: any, req: any, res: any) => {
          console.error('Proxy error:', err);
          res.writeHead(500, {
            'Content-Type': 'application/json',
          });
          res.end(JSON.stringify({ error: 'Backend API unavailable' }));
        },
        onProxyReq: (proxyReq: any, req: any, res: any) => {
          console.log('Proxying request to:', proxyReq.getHeader('host') + proxyReq.path);
        },
      },
    },
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "mapbox-gl/dist/mapbox-gl.css": path.resolve(__dirname, "node_modules/mapbox-gl/dist/mapbox-gl.css"),
      "mapbox-gl": path.resolve(__dirname, "node_modules/mapbox-gl/dist/mapbox-gl.js"),
    }
  },
}))
