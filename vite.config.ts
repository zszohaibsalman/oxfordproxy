import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// SPA fallback middleware: serve index.html (as text/html) for any non-asset
// request so client-side routes like /schools/eng resolve to the React app.
const spaFallback = () => ({
  name: "spa-fallback",
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      const url = (req.url || "/").split("?")[0];
      const isAsset = /\.[a-zA-Z0-9]+$/.test(url);
      const isInternal = url.startsWith("/@") || url.startsWith("/node_modules") || url.startsWith("/src/");
      if (req.method === "GET" && !isAsset && !isInternal) {
        req.url = "/index.html";
        res.setHeader("Content-Type", "text/html; charset=utf-8");
      }
      next();
    });
  },
  configurePreviewServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      const url = (req.url || "/").split("?")[0];
      const isAsset = /\.[a-zA-Z0-9]+$/.test(url);
      if (req.method === "GET" && !isAsset) {
        req.url = "/index.html";
        res.setHeader("Content-Type", "text/html; charset=utf-8");
      }
      next();
    });
  },
});

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5000,
  },
  preview: {
    host: "0.0.0.0",
    port: 5000,
  },
  plugins: [react(), spaFallback()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@assets": path.resolve(__dirname, "./src/assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
