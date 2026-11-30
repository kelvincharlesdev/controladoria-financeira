---
description: Run the quality and security review gate for an OpenSpec change
---

Run the review gate for an OpenSpec change. This command is read-only for product code:
it runs checks, delegates two reviews, and writes the reports.

**Input**: Optionally specify a change name after `/opsx-review` (e.g., `/opsx-review migrate-foundation`). If omitted, infer it from conversation context; if ambiguous, prompt.

**Steps**

1. **Select the change**

   - Use the provided name or infer the single active change.
   - Announce: `Reviewing change: <name>`.

2. **Read the change context**

   ```bash
   openspec status --change "<name>" --json
   openspec instructions apply --change "<name>" --json
   ```

   Read every path under `contextFiles` (proposal, specs, design, tasks). Note the
   change directory.

3. **Collect the review surface**

   ```bash
   git status --short
   git diff --stat
   git diff --name-only
   ```

   Include untracked files in the review list. For a large diff, pass the file list and
   the relevant diff hunks to the reviewers instead of the whole repository.

4. **Run deterministic checks**

   Run, in order, and capture the output and exit code:

   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```

   Do not fix anything. Record failed commands as gate failures. The command must still
   produce both review reports when a check fails.

5. **Run both reviewers in parallel**

   Use the Task tool twice, in one message:

   - `subagent_type: "frontend-reviewer"`
   - `subagent_type: "security-reviewer"`

   Each prompt must include:
   - The change name and context file paths.
   - The changed-file list and relevant diff.
   - The check results (pass/fail and error summary).
   - The instruction to return only the report in the format defined by the agent.

6. **Write the reports**

   Write the returned reports verbatim, with a short header, to:

   - `openspec/changes/<name>/review-quality.md`
   - `openspec/changes/<name>/review-security.md`

   Header fields: `Change`, `Date`, `Checks` (typecheck/lint/test/build), and the
   reviewer verdict. If a reviewer output lacks a verdict, mark it `FAIL` and explain.

7. **Summarize the gate**

   Print a table with: quality verdict, security verdict, BLOCKER count, HIGH count, and
   the four check results. Then print exactly one of:

   - `Gate: GREEN — ready to archive` when both verdicts are PASS, there are no
     BLOCKER/HIGH findings, and all checks passed.
   - `Gate: RED — do not archive` otherwise, followed by the blocking items.

**Guardrails**

- Never edit product code, specs, or tasks in this command.
- Never archive the change.
- Do not hide warnings or failed checks in the reports.
- Redact real data: cite paths and lines, but never quote creditor names, amounts,
  spreadsheet rows, or private golden contents in the reports.
- If a reviewer cannot access a file, record it as a gap, not a finding without evidence.
- The deterministic checks are authoritative; a reviewer PASS cannot override a failed
  check.
