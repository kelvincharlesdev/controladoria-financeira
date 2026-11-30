# Quality review — migrate-foundation

- **Change:** `migrate-foundation`
- **Date:** 2026-11-30
- **Checks:** typecheck PASS; lint PASS; test PASS (14 tests, 2 files); build PASS (static export)
- **Reviewer verdict:** PASS

---

# Frontend review — migrate-foundation
Verdict: PASS

## Summary
The foundation aligns with the proposal, design, spec, and roadmap: pinned toolchain versions, strict TypeScript, static export, layer boundaries, privacy-first ignores, legacy preservation, golden harness, and review gate are all present. No product behavior is introduced beyond the smoke page, and the supplied `pnpm verify` evidence is green (typecheck, zero-warning lint, 14 tests across 2 files, static build). The supplied probes confirm core purity, boundary direction, and privacy behavior.

## Findings

| Severity | File:line | Problem | Evidence | Fix |
| --- | --- | --- | --- | --- |
| — | — | No findings | — | — |

No findings.

## Parity notes
- Formatters preserve the `value || 0` fallback and the specified Intl precision; colocated specs cover currency, detailed currency, percent, number, compact currency, text normalization, numeric parsing, HTML escaping, sums, averages, and safe division. Month names, order, `YEAR`, and month helpers are covered by tests.
- `output: "export"` with `trailingSlash` and unoptimized images keeps the app static; the smoke page is a server component with semantic `main`/`h1` structure and pt-BR copy.
- `.gitignore` excludes `planilhas/`, workbooks, private fixtures and golden captures, the legacy HTML, `.env`/`.env.*`, dependencies, `.next/`, `out/`, coverage, and logs, while unignoring only `.gitkeep` and synthetic captures; supplied checks confirm duplicate root HTML is removed.
- ESLint boundaries and core restrictions cover React/Next/Node imports, JSX, dynamic `import()`, `require()`, `react/jsx-runtime`, `zlib`, browser globals, and the intended layer directions. The supplied probes and `pnpm verify` run are green.
- The review gate is wired correctly: reviewers are read-only and deny network, subagents, private reads, workbooks, legacy, and env reads; apply requires the gate; archive blocks missing reports, `FAIL`, or `BLOCKER`/`HIGH` findings. The golden loader uses the required `1e-6` tolerance and the capture guide is local-only.
- No product screens, charts, import UI, persistence, or real golden captures exist yet, so manual UI parity and real-data golden comparisons remain for later changes. The legacy file was intentionally not opened, so its byte-for-byte check was not repeated here.
