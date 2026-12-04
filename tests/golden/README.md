# Golden captures

Synthetic golden files live here and are committed as `*.synthetic.json`.
Synthetic workbooks use `*.synthetic.xlsx`. Real captures live in
`tests/golden/private/` and are ignored by git.

> The legacy page embeds real financial data and loads `xlsx@0.18.5` plus
> Chart.js from a CDN without SRI. Capture in a disposable or offline browser
> profile, use only trusted workbooks, and never quote real names or amounts in
> commits or review reports.

## One-time capture from the legacy dashboard

1. Open `legacy/Controladoria_Financeira_2026 (3).html` in a disposable or
   offline browser profile.
2. Import the private workbook from `tests/fixtures/private/` (use the derived
   `*-6h.xlsx` file for the debt sheet).
3. Open DevTools, go to **Console**, and run:

   ```js
   copy(localStorage.getItem("controladoria-financeira-2026-v11"));
   ```

4. Paste the clipboard into a new file under `tests/golden/private/`, for example
   `tests/golden/private/planilha-exemplo-1.json`.
5. Repeat for the second workbook.
6. Never commit files under `tests/golden/private/`; they contain real data. When
   citing a capture, use the file path and numeric assertion only, never names or
   amounts.

## Using a capture

```ts
import { loadPrivateGolden } from "@/tests/helpers/golden";

const golden = loadPrivateGolden<{ cheques: unknown }>("planilha-exemplo-1.json");
```

Compare numbers with `expectDeepClose(actual, expected)` from
`tests/helpers/golden.ts`; the default tolerance is `1e-6`.

## Import parity capture

`tests/import-private-parity.spec.ts` reads
`tests/golden/private/import-private.json` shaped as
`{ input, options, expected }`, where `input` names a workbook under
`tests/fixtures/private/` and `expected` is the `importWorkbooks(...).data`
payload. An optional ignored `tests/fixtures/private/creditor-aliases.json`
supplies the real alias table. Missing capture or workbook files skip the test;
never commit either file.
