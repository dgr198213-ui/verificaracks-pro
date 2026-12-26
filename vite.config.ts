// Lovable's Vite preset supplies TanStack Start, React, Tailwind and Nitro.
// SPA mode emits a static application shell; GitHub Pages serves the assets only.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    base: "/verificaracks-pro/",
  },
  tanstackStart: {
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/_shell.html",
        crawlLinks: false,
      },
    },
    server: { entry: "server" },
  },
});
