## Context

The legacy dashboard is a single HTML file with ~11.5k lines, CSS, JavaScript, embedded data, Chart.js, and SheetJS. It has no repository, build, tests, or lint. The migration must preserve business behavior while making the code reviewable and testable. This change builds the foundation only; domain, shell, import UI, pages, and hardening arrive in later changes.

The real spreadsheets live in `planilhas/` and contain sensitive financial data. The legacy HTML also embeds a real dataset. Both must stay out of version control and out of the static bundle.

## Goals / Non-Goals

**Goals:**

- Create a reproducible Next.js/TypeScript/Tailwind project with static export.
- Protect real data with a privacy-first repository boundary.
- Freeze the legacy HTML as the parity reference.
- Establish a unit-only parity harness using captured golden JSON.
- Establish the automated review gate for every change.
- Version the 13-change migration roadmap.

**Non-Goals:**

- Porting domain rules, import parsers, UI, pages, or persistence wiring.
- Adding product features, authentication, backend, database, or multi-year support.
- Adding Playwright, axe, or end-to-end tests.
- Changing any business behavior.

## Decisions

### 1. Manual foundation, not `create-next-app`

Scaffold files are created explicitly instead of running `create-next-app` in a non-empty directory. This avoids interactive prompts and protects `AGENTS.md`, `openspec/`, `planilhas/`, and the legacy HTML.

### 2. Pinned versions

Use Next 16.4.6, React 19.3.0, TypeScript 6.0.3, Tailwind 4.3.5, Zod 4.6.7, Vitest 5.1.2, and SheetJS 0.20.3 from the official tarball. TypeScript 7.0.2 was the first choice, but `typescript-eslint` 8.74 does not support it yet, so the approved 6.0.3 fallback is pinned. Pinning protects parity and avoids the npm `xlsx@0.18.5` CVEs.

### 3. Static export

`next.config.ts` uses `output: "export"`. The app is local-first and Vercel-static; there is no server runtime.

### 4. Layer boundaries

`types/` is the leaf contract layer (Zod schemas and inferred types). `core/` may import `types/` but never React, Next, JSX, dynamic `import()`, `require()`, Node APIs, browser APIs, or host globals. UI may import `types/` and `core/format`; UI must not import `core/domain` or `core/import` directly. `eslint-plugin-boundaries` enforces this.

### 5. Unit-only parity

Golden JSON is captured once from the legacy `localStorage` payload, then consumed by Vitest. No browser test suite is added. UI parity is a manual side-by-side checklist in later page changes.

### 6. Debt fixture derivation

The real debt sheet is 5 institutions + total in G; the legacy parser expects 6 + H. A one-off script derives private 6+H copies for legacy golden capture only. The new parser will be generalized in `migrate-core-import` to read both layouts.

### 7. Legacy reference is local-only

The legacy HTML embeds real creditor names, amounts, budgets, indicators, and an import timestamp. It is kept byte-for-byte under `legacy/` for local parity checks but is gitignored. The repository commits only the harness, not the reference file.

### 8. Review gate

Two read-only subagents (`frontend-reviewer`, `security-reviewer`) and `/opsx-review` produce `review-quality.md` and `review-security.md` in each change. `opsx-apply` ends with the gate; `opsx-archive` refuses without green reports. Deterministic local checks remain authoritative.

## Risks / Trade-offs

- [Golden capture is manual] → Document the console steps; keep the loader ready and capture before import tests.
- [SheetJS tarball availability] → Pin the official 0.20.3 URL; if unavailable, pause and ask instead of falling back to a vulnerable npm version.
- [Tooling drift with Next 16 / TS 6] → Pin exact versions and verify all scripts in this change.
- [Real data leakage] → `.gitignore` first, private fixtures/golden directories, no real data under `public/`.
- [Review agent non-determinism] → Fixed rubric, required evidence, and local checks as the hard gate.

## Migration Plan

1. Initialize git and privacy boundaries.
2. Add scaffold, configs, and pinned dependencies.
3. Add minimal `app/` smoke page and `types/`/`core/` skeleton.
4. Freeze `legacy/` and add the 6+H derivation script.
5. Add golden directories, loader contract, and capture instructions.
6. Add review agents, `/opsx-review`, and archive gate.
7. Add `openspec/roadmap.md`.
8. Run install, build, typecheck, lint, and tests.

Rollback: delete the new files and `git checkout` the previous commit; the legacy HTML remains untouched.

## Open Questions

- Golden JSON capture is the only manual step; the user must import each private workbook in the legacy HTML and copy the `localStorage` payload.
