## Why

The dashboard lives in a single 489 KB HTML file with embedded CSS, JavaScript, and data. Every change risks breaking calculations that have no automated protection. Before any behavior is ported, the project needs a reproducible foundation: repository safety, a pinned toolchain, a frozen legacy reference, a parity harness, and an automated review gate.

## What Changes

- Initialize the repository with a privacy-first `.gitignore` that keeps real spreadsheets and real golden captures out of version control.
- Add the Next.js 16.4.6 + TypeScript + Tailwind 4.3.5 foundation with static export enabled.
- Add the quality toolchain: ESLint boundaries, Prettier, Vitest, typecheck, lint, test, coverage, and build scripts.
- Keep the legacy HTML locally under `legacy/` as the parity reference; it is gitignored because it embeds real data.
- Add the 6+H derivation script and the golden-capture workflow for the real spreadsheets.
- Add the roadmap for the 13 migration changes.
- Add the `frontend-reviewer` and `security-reviewer` agents plus `/opsx-review`, with the archive gate.
- No product behavior changes in this change; the app shell and domain arrive in later changes.

## Capabilities

### New Capabilities
- `migration-foundation`: repository safety, pinned toolchain, legacy reference, golden parity harness, review gate, and migration roadmap.

### Modified Capabilities

## Impact

- Repository root: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `prettier.config.mjs`, `vitest.config.ts`, `postcss.config.mjs`.
- New directories: `app/`, `types/`, `core/`, `legacy/`, `scripts/`, `tests/`, `openspec/roadmap.md`, `.opencode/agent/`, `.opencode/commands/`.
- OpenSpec: `openspec/changes/migrate-foundation/`, `openspec/config.yaml` rules.
- No production data is added to the bundle; real spreadsheets and the legacy HTML remain local and ignored.
