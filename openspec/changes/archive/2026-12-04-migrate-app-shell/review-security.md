# Security review — migrate-app-shell

- **Change:** migrate-app-shell
- **Date:** 2026-12-03
- **Checks:** typecheck PASS · lint PASS · test PASS · build PASS (static export)
- **Verdict:** PASS

---

## 1. Verdict

Verdict: PASS

## 2. Summary

The prior findings are resolved: both persistence paths now reject raw strings over `MAX_ENVELOPE_LENGTH` before `JSON.parse`, and `restoreAppData` evaluates v12 and v11 together, filters candidates at or above the seed time, and selects the newest with v12 winning ties. The unbounded-cardinality concern is sufficiently mitigated for this local static threat model by the 10 MB pre-parse cap, with browser `localStorage` quota further bounding stored payloads; per-array `.max()` bounds would be optional hardening, not a security gap. The seed spec now asserts synthetic naming/source without real entity names, and `formatDateTime` is pinned to `America/Sao_Paulo` while warning output remains React text. Malformed timestamps still resolve to zero without crashing, future-dated parseable timestamps follow the documented newer-wins rule, and no `BLOCKER` or `HIGH` findings remain.

## 3. Findings

No findings.

## 4. Privacy check

`.gitignore:20-42` still excludes `planilhas/`, private fixtures, private golden captures, and spreadsheet extensions. Private `.xlsx` fixtures remain local under `tests/fixtures/private/` and private golden data under `tests/golden/private/`, both ignored; no changed source imports those paths. The committed seed is synthetic (`base-sintetica.xlsx`, synthetic creditor/channel/institution labels), and the updated seed spec no longer embeds real entity names. `public/` and `out/` are absent from the working tree, so the emitted bundle could not be inspected directly; however, there are no private-path imports, no route handlers or server-only code, and the build is a static export. The only real entity string is the company brand retained in app metadata/top bar, which is not financial data.

## 5. No findings

No findings.
