import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // `server-only` throws when imported outside a React Server environment.
    alias: { "server-only": path.resolve(__dirname, "src/test/empty.ts") },
  },
});
