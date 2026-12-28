import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Without this, Vitest replaces every style sheet with an empty text and the
    // tests that read the colours would pass without checking anything.
    css: true,
    setupFiles: ["./src/test/setup.ts"],
  },
});
