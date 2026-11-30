import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(process.cwd()),
    },
  },
  test: {
    environment: "node",
    include: ["**/*.spec.ts", "**/*.spec.tsx"],
    exclude: ["node_modules", ".next", "out", "legacy"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["core/**/*.ts", "types/**/*.ts"],
      exclude: ["**/*.spec.ts", "**/*.spec.tsx"],
    },
  },
});
