import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    server: {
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
