/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "client",
  plugins: [react()],
  build: {
    outDir: "../dist/client",
    emptyOutDir: true,
  },
  server: {
    // In `npm run dev:client`, send API calls to a `jobif` server running on its default port.
    proxy: { "/api": "http://localhost:4321" },
  },
  test: {
    root: ".",
    include: ["core/**/*.test.ts", "server/**/*.test.ts", "cli/**/*.test.ts"],
  },
});
