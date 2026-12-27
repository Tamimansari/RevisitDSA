# RevisitDSA evidence

## Stage 1 — Understand

**Work.** Created a separate local repository. Defined the learner’s problem, the role of bookmarks and spreadsheets, the release boundaries, and five observable acceptance criteria. Wrote contributor instructions for the staged workflow, local development, testing, data handling, and commits.

**Codex features.** Used the workspace shell to inspect and initialize the repository and the patch tool to author Markdown. Created the project’s AGENTS.md for subsequent stages.

**Model and effort.** Model and reasoning-effort selections are unverified. The model-picker values have not been supplied. This stage involved checking scope and calendar examples, followed by routine documentation edits.

**Commands and results**

- `pwd && ls -la` in the workspace showed existing unrelated files and no RevisitDSA directory.
- `mkdir -p RevisitDSA/docs && git init -b main RevisitDSA` created the project directory and initialized an empty local repository on main.
- `git status --short --untracked-files=all` in RevisitDSA listed exactly AGENTS.md, EVIDENCE.md, and docs/PROBLEM.md as new files.
- `rg -c '^[1-5]\. ' docs/PROBLEM.md` returned 5, confirming the acceptance-criteria count. Runtime tests do not apply at this stage.
