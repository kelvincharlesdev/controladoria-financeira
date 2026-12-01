import js from "@eslint/js";
import { builtinModules } from "node:module";
import nextPlugin from "@next/eslint-plugin-next";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const nodeBuiltins = [...new Set(builtinModules.map((name) => name.replace(/^node:/, "")))]
  .filter((name) => name !== "domain");
const coreSafeGlobals = new Set(Object.keys(globals.es2024));
const coreForbiddenGlobals = [
  ...new Set([...Object.keys(globals.browser), ...Object.keys(globals.node)]),
]
  .filter((name) => !coreSafeGlobals.has(name))
  .map((name) => ({
    name,
    message: "The core layer must stay free of browser and Node globals.",
  }));

const nextRules = {
  ...(nextPlugin.configs?.recommended?.rules ?? {}),
  ...(nextPlugin.configs?.["core-web-vitals"]?.rules ?? {}),
};

export default tseslint.config(
  {
    ignores: [
      "node_modules/",
      ".next/",
      "out/",
      "coverage/",
      "legacy/",
      "planilhas/",
      "next-env.d.ts",
      "tests/fixtures/private/",
      "tests/golden/private/",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "@next/next": nextPlugin,
      "react-hooks": reactHooks,
    },
    rules: {
      ...nextRules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { project: "./tsconfig.json" },
      },
      "boundaries/elements": [
        { type: "core-format", pattern: "src/core/format" },
        { type: "core", pattern: "src/core" },
        { type: "types", pattern: "src/types" },
        { type: "app", pattern: "src/app" },
        { type: "containers", pattern: "src/containers" },
        { type: "blocks", pattern: "src/blocks" },
        { type: "components", pattern: "src/components" },
        { type: "hooks", pattern: "src/hooks" },
        { type: "state", pattern: "src/state" },
        { type: "tests", pattern: "tests" },
      ],
      "boundaries/ignore": ["**/*.spec.ts", "**/*.spec.tsx"],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "types" } },
              allow: { to: { element: { type: "types" } } },
            },
            {
              from: { element: { type: "core" } },
              allow: { to: { element: { types: ["core", "core-format", "types"] } } },
            },
            {
              from: { element: { type: "core-format" } },
              allow: { to: { element: { type: "types" } } },
            },
            {
              from: { element: { type: "state" } },
              allow: {
                to: { element: { types: ["state", "types", "core", "core-format"] } },
              },
            },
            {
              from: { element: { type: "hooks" } },
              allow: {
                to: { element: { types: ["hooks", "state", "types", "core-format"] } },
              },
            },
            {
              from: { element: { type: "components" } },
              allow: {
                to: { element: { types: ["components", "types", "core-format"] } },
              },
            },
            {
              from: { element: { type: "blocks" } },
              allow: {
                to: {
                  element: {
                    types: ["blocks", "components", "hooks", "types", "core-format"],
                  },
                },
              },
            },
            {
              from: { element: { type: "containers" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "containers",
                      "blocks",
                      "components",
                      "hooks",
                      "state",
                      "types",
                      "core-format",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "app" } },
              allow: {
                to: { element: { types: ["app", "containers", "types", "core-format"] } },
              },
            },
            {
              from: { element: { type: "tests" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "app",
                      "containers",
                      "blocks",
                      "components",
                      "hooks",
                      "state",
                      "types",
                      "core",
                      "core-format",
                    ],
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/core/**/*.{ts,tsx}"],
    ignores: ["**/*.spec.ts", "**/*.spec.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-dom",
                "react-dom/*",
                "next",
                "next/*",
                "node:*",
                ...nodeBuiltins,
              ],
              message: "The core layer must stay free of React, Next.js, and Node APIs.",
            },
          ],
          paths: [
            {
              name: "domain",
              message: "The core layer must stay free of React, Next.js, and Node APIs.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...coreForbiddenGlobals,
        { name: "globalThis", message: "The core layer must not access host globals." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression",
          message: "The core layer must use static imports only.",
        },
        {
          selector: "CallExpression[callee.name='require']",
          message: "The core layer must not use require().",
        },
        {
          selector: "JSXElement",
          message: "The core layer must stay .ts and must not contain JSX.",
        },
        {
          selector: "JSXFragment",
          message: "The core layer must stay .ts and must not contain JSX.",
        },
      ],
    },
  },
  {
    files: ["*.config.{ts,mjs,js}", "scripts/**/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
  },
  prettier,
);
