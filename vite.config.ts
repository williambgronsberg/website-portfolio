import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  // Prod (williambgronsberg.no) is served from the root. The dev build sets
  // BASE_PATH=/website-portfolio-dev/ for its GitHub Pages project URL.
  base: process.env.BASE_PATH || "/",
  build: {
    outDir: "dist",
    // Firebase is most of the bundle; it is cached after the first visit.
    chunkSizeWarningLimit: 800,
  },
});
