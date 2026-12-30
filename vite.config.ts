import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: {
    preset: "node-server",
  },
  vite: {
    environments: {
      client: {
        build: {
          rollupOptions: {
            input: {
              index: "virtual:tanstack-start-client-entry",
            },
          },
        },
      },
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      headers: {
        // Keep Firebase Auth popup communication working in local dev
        "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
      },
    },
    worker: {
      format: "es",
    },
  },
});
