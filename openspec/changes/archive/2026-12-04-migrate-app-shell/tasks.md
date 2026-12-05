## 1. AppData contract

- [x] 1.1 Add `src/types/app-data.ts` with `appDataSchema` composed from revenue, delinquency, expense groups, budget groups, indicators, data quality, and optional debt projection, plus the inferred `AppData` type
- [x] 1.2 Re-export the AppData contract from `src/types/index.ts`
- [x] 1.3 Add a colocated `app-data.spec.ts` proving valid payloads parse, twelve-slot arrays are enforced, optional debt projection is accepted, and unknown keys are stripped
- [x] 1.4 Confirm the contract imports only `src/types` and defines no storage key, envelope, seed, or active months

## 2. Synthetic seed

- [x] 2.1 Add `src/core/seed/demo-data.ts` with an `AppData`-typed payload using synthetic names and amounts, twelve-slot arrays, and a fixed valid `dataQuality.importedAt`
- [x] 2.2 Add `src/core/seed/index.ts` and re-export it from `src/core/index.ts`
- [x] 2.3 Add a colocated seed spec proving the seed parses as `AppData`, uses twelve slots, and contains no real names or amounts
- [x] 2.4 Confirm no legacy `DEMO_DATA` content or private capture is copied into committed source

## 3. Pure persistence and migration

- [x] 3.1 Add `src/core/persistence/envelope.ts` with `encodeEnvelope(data, savedAt)` writing `{ savedAt, sourceImportedAt, data }` and `sourceImportedAt = dataQuality.importedAt ?? null`
- [x] 3.2 Add `decodeEnvelope(raw)` returning validated `AppData` or `null`, and a v12 storage-key constant
- [x] 3.3 Add `src/core/persistence/migrate-v11.ts` mapping `cheques` → `delinquency`, `faturamento` → `revenue`, and positional creditors → `{ name, deposited, returned }`, then validating with `AppData`
- [x] 3.4 Add `src/core/persistence/restore.ts` implementing newer-wins (`sourceImportedAt ?? savedAt` vs seed `importedAt`, saved kept when `>=`, unparseable timestamps treated as zero) across v12 then v11
- [x] 3.5 Add `src/core/persistence/index.ts` and re-export it from `src/core/index.ts`
- [x] 3.6 Add colocated specs for envelope round-trip, invalid envelope fallback, v11 key/creditor mapping, equal-time saved preference, older-saved rejection, and malformed timestamp handling
- [x] 3.7 Confirm the persistence slice imports no React, Next, browser globals, or `localStorage`

## 4. Provider, reducer, and hooks

- [x] 4.1 Add `src/state/app-data/` with the reducer handling `replaceData`, `resetToSeed`, and hydration completion, deriving `activeMonths` with `recalculateActiveMonths` on load, migration, replace, and reset
- [x] 4.2 Add `AppDataProvider` that initializes to the seed for SSR, restores v12 then v11 in a mount effect, and only enables persistence after hydration
- [x] 4.3 Add a storage adapter in state that reads/writes the v12 key via `localStorage` and catches unavailable or throwing storage without crashing
- [x] 4.4 Add the persist effect so the provider is the only writer and the seed cannot overwrite a restored payload
- [x] 4.5 Add explicit `src/state/index.ts` and `src/hooks/` selectors (`useAppData`, `useActiveMonths`, `useDataQuality`, actions) with an explicit hooks barrel
- [x] 4.6 Add colocated specs/reducer tests proving restore-before-persist, newer-wins, reset to seed, active-month derivation, and storage-failure containment
- [x] 4.7 Confirm components and hooks respect the boundary policy and no presentational component touches `localStorage`

## 5. App shell

- [x] 5.1 Add `src/components/` presentational units for the top bar (brand "Controladoria Financeira 2026") and the navigation targets
- [x] 5.2 Add `src/containers/app-shell/` client container with the seven stable tab keys in legacy order, one active target with `aria-current="page"`, and a page area that shows only the active target
- [x] 5.3 Add pt-BR placeholders for the screens delivered in later changes, without fabricated KPIs, charts, or totals
- [x] 5.4 Mount `AppDataProvider` in `src/app/layout.tsx` and replace `src/app/page.tsx` with the shell render path; keep `lang="pt-BR"` and the app title
- [x] 5.5 Ensure the header and navigation persist across tab switches and the layout is keyboard operable with a labeled navigation landmark and real buttons
- [x] 5.6 Add colocated component/container specs proving seven targets, legacy order and labels, single active target, and placeholder rendering

## 6. Base summary

- [x] 6.1 Render the pt-BR base summary from `dataQuality` (source, formatted update time, last active month, warning count) using `src/core/format`, adding a timezone-fixed `formatDateTime` because no date helper existed
- [x] 6.2 Add the legacy fallback wording for missing source or import time and cover it with a spec
- [x] 6.3 Confirm the only new formatting helper is `formatDateTime` and that existing currency/number/percent helpers are reused

## 7. Verification and review

- [x] 7.1 Run `pnpm typecheck` with zero errors
- [x] 7.2 Run `pnpm lint` with zero warnings and confirm the core, types, state, hooks, components, containers, and app boundaries pass
- [x] 7.3 Run `pnpm test` and confirm all contract, seed, persistence, state, and shell specs pass
- [x] 7.4 Run `pnpm build` and confirm the static export succeeds without a server runtime
- [x] 7.5 Confirm `git status` shows no real workbook, private fixture, private capture, or legacy file staged
- [x] 7.6 Run `/opsx-review` and attach `review-quality.md` and `review-security.md` with no BLOCKER or HIGH findings
