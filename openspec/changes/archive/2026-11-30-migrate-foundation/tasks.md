## 1. Repository and privacy

- [x] 1.1 Initialize the git repository
- [x] 1.2 Create `.gitignore` covering `planilhas/`, private fixtures/golden, the legacy HTML, workbooks, `.env*`, `node_modules/`, `.next/`, `out/`, and coverage output
- [x] 1.3 Verify real workbooks, private captures, and the legacy HTML are ignored

## 2. Scaffold and toolchain

- [x] 2.1 Create `package.json` with pinned dependencies and scripts
- [x] 2.2 Install dependencies with pnpm, including the official SheetJS 0.20.3 tarball
- [x] 2.3 Add strict `tsconfig.json` with `@/*` alias
- [x] 2.4 Add `next.config.ts` with static export
- [x] 2.5 Add Tailwind 4 and PostCSS configuration plus global styles
- [x] 2.6 Add ESLint flat config with Next, TypeScript, boundaries, react-hooks, and jsx-a11y
- [x] 2.7 Add Prettier configuration and ignore file
- [x] 2.8 Add Vitest configuration with coverage
- [x] 2.9 Add minimal `app/layout.tsx` and `app/page.tsx` smoke page

## 3. Contracts and architecture skeleton

- [x] 3.1 Create `types/months.ts` with `MONTHS`, `MonthName`, and month helpers
- [x] 3.2 Create `types/import.ts` with import file/result contracts and Zod schema
- [x] 3.3 Create `core/format` with the exact legacy formatters and a unit spec
- [x] 3.4 Create `core/index.ts` public surface and verify boundary lint rules

## 4. Legacy reference and parity harness

- [x] 4.1 Copy the original HTML to gitignored `legacy/` and verify it byte-for-byte
- [x] 4.2 Add `scripts/derive-6h.mjs` for the private 6+H debt fixture
- [x] 4.3 Derive 6+H copies from the two real workbooks into `tests/fixtures/private/`
- [x] 4.4 Create `tests/fixtures/`, `tests/fixtures/private/`, `tests/golden/`, and `tests/golden/private/`
- [x] 4.5 Add the golden loader helper with float tolerance
- [x] 4.6 Add the one-time legacy golden capture guide

## 5. Review gate and roadmap

- [x] 5.1 Create `openspec/roadmap.md` with the 13 changes and dependencies
- [x] 5.2 Create `.opencode/agent/frontend-reviewer.md`
- [x] 5.3 Create `.opencode/agent/security-reviewer.md`
- [x] 5.4 Create `.opencode/commands/opsx-review.md`
- [x] 5.5 Wire the review gate into `opsx-apply`
- [x] 5.6 Wire the archive gate into `opsx-archive`
- [x] 5.7 Update `AGENTS.md` and `openspec/config.yaml` with the workflow rules

## 6. Verification

- [x] 6.1 Run `pnpm install` and confirm the lockfile is generated
- [x] 6.2 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`
- [x] 6.3 Confirm `planilhas/`, private fixtures, and the legacy HTML are absent from `out/`
- [x] 6.4 Run `/opsx-review` and attach both review reports
