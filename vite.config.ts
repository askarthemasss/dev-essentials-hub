import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { createSocialMiddleware } from "./mcp/social-http.ts";

// https://vitejs.dev/config/
export default defineConfig(({mode}) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), ...(mode === "social-local" ? [{
    name: "local-social",
    configurePreviewServer(server) { server.middlewares.use(createSocialMiddleware()); },
  }] : [])],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
}));
