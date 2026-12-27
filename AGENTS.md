# Repository Guidelines

## Work one stage at a time

Follow the requested sequence: Understand, Plan, Build, Test, Review, Document, Ship, Automate. Complete only the stage named in the current request, append its evidence, and wait. Use `docs/PROBLEM.md` as the scope and acceptance baseline.

## Keep the project local and original

Use plain HTML, CSS, and JavaScript. Keep learner records in browser localStorage and use JSON files for manual backups. Keep all runtime assets local. Exclude backends, external APIs, analytics, and credentials. Write original code and copy. Use invented problem titles and dates in fixtures and screenshots. Keep employer materials, real learner exports, and secrets out of Git.

## Run and test

The Understand stage contains documentation only. Once the app exists, serve the repository root with `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. Reuse that origin between sessions so the browser opens the same storage.

Once tests exist, run `node --test` from the root using Node’s built-in test runner. Use fixed calendar dates for scheduling tests. Check persistence and JSON restore in a disposable browser profile. Record the number of tests executed as well as the outcome.

## Commits and evidence

Keep commits small and focused on one purpose. Use an imperative subject that says what changed. Review the diff before committing.

Append one entry per stage to `EVIDENCE.md`. Record the work, features actually used, available model and effort information, why that effort was appropriate, and the commands and observed results. Prefer higher reasoning effort for Plan and Review and lower effort for routine edits when selectable. Mark unavailable settings explicitly.
