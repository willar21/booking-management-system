import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { authApiPlugin } from "./vite.auth-api-plugin";

/**
 * Vite Configuration
 *
 * DEPLOY-003: sourcemap disabled in production so source is not exposed.
 */

export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), authApiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    sourcemap: false,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
}));
