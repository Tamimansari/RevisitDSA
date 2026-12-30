# RevisitDSA evidence

## Stage summary

**Codex chat settings checked on 29 December 2026.** The project chat showed `gpt-6.3-astra` with **High** reasoning effort during the submission review. Per-turn picker settings were unavailable. The table uses the [original stage records](https://github.com/Tamimansari/RevisitDSA/blob/5e65a29524564751e0296220e0c59fa4aefd307d/EVIDENCE.md) for historical claims. A request for higher effort does not establish the selected level.

| Stage | Main Codex features used | Model recorded at the time | Reasoning effort | Commits |
|---|---|---|---|---|
| 1. Understand | Shell, Markdown patches, AGENTS.md | not verified | not verified | `e4c078c` |
| 2. Plan | AGENTS.md, shell, patch editing, Git | not verified | Higher effort requested, setting not verified | `a8ce1fb` |
| 3. Build | AGENTS.md, code patches, shell, Git | `gpt-6.3-astra` | not verified | `9489067`, `d20c340`, `a195291` |
| 4. Test | Node tests, browser automation, screenshots | `gpt-6.3-astra` | not verified | `3d46ff6` |
| 5. Review | Diff review, regression tests, Chrome checks | `gpt-6.3-astra` | Higher effort requested, setting not verified | `089c9c2` |
| 6. Document | Source inspection, image viewing, Markdown patches | `gpt-6.3-astra` | not verified | `456b91a` |
| 7. Ship | In-app browser, Git, GitHub API, Pages verification | `gpt-6.3-astra` | not verified | `cdc8e82` |
| 8. Automate | Workflow editing, GitHub API, Actions logs | GPT-6 family, variant not verified | not verified | `4b41599`, `5e65a29` |
| Submission review | Chat settings, Git history, manual diff review | `gpt-6.3-astra` | High | [PR #2 commits](https://github.com/Tamimansari/RevisitDSA/pull/2/commits) |

Commit IDs reflect the corrected author history described in Stage 3.

## Stage 1 — Understand

**Work.** Created a separate local repository. Defined the learner’s problem, the role of bookmarks and spreadsheets, the release boundaries, and five observable acceptance criteria. Wrote contributor instructions for the staged workflow, local development, testing, data handling, and commits.

**Codex features.** Used the workspace shell to inspect and initialize the repository and the patch tool to author Markdown. Created the project’s AGENTS.md for subsequent stages.

**Model and effort.** Both settings are not verified. The scope check covered the learner problem and five acceptance criteria.

**Commands and results**

- `pwd && ls -la` in the workspace showed existing unrelated files and no RevisitDSA directory.
- `mkdir -p RevisitDSA/docs && git init -b main RevisitDSA` created the project directory and initialized an empty local repository on main.
- `git status --short --untracked-files=all` in RevisitDSA listed exactly AGENTS.md, EVIDENCE.md, and docs/PROBLEM.md as new files.
- `rg -c '^[1-5]\. ' docs/PROBLEM.md` returned 5, confirming the acceptance-criteria count. Runtime tests do not apply at this stage.

## Stage 2 — Plan

**Initial draft.** Wrote `docs/PLAN.md` describing file responsibilities, the versioned problem record, local-calendar scheduling, storage writes, and backup replacement. Mapped each of the five criteria to inputs, actions, and observable outcomes.

**Codex features.** Consulted AGENTS.md and the Stage 1 brief, used the workspace shell for inspection and document checks, and the patch tool for the plan and this log.

**Model and effort.** Both settings are not verified. Higher effort was requested to work through interval boundaries and failed imports before writing code.

**Commands and results** (from the repository root)

- `cat AGENTS.md docs/PROBLEM.md EVIDENCE.md` returned the project rules, five criteria, and existing stage record.
- `git status --short --untracked-files=all` initially listed the three Stage 1 documents. After drafting, it also listed `docs/PLAN.md`. All four files were untracked.
- `rg -n '^\| [1-5]\. ' docs/PLAN.md` found five numbered acceptance-test rows on lines 60–64.
- The following command extracted the JSON example, printed its version 1 document with one example record, and exited successfully.

~~~sh
sed -n '/^```json$/,/^```$/p' docs/PLAN.md | sed '1d;$d' | python3 -m json.tool
~~~

Application tests and browser checks are planned for Test.

- `tail -n 1 EVIDENCE.md` confirmed the existing final line after the first append patch failed to match its context. The corrected patch appended this entry.

### Plan revision and stage commits

**Work and features.** Used AGENTS.md, the workspace shell, the patch tool, and local Git. Updated the proposed layout to `src/`, specified the five record fields and three pure function signatures, ordered Build tasks, and checked the five acceptance cases against the Understand brief.

Planning focused on the interval index at both ends of the ladder, actual review dates, and preserving records during a failed import.

**Commands and results**

- `git status --short --branch --untracked-files=all` showed four untracked documents before the stage split. Read them with `cat` to check scope.
- `git add -- AGENTS.md docs/PROBLEM.md EVIDENCE.md` staged the Understand files with only Stage 1 evidence. `git diff --cached --check` passed. `git diff --cached --stat` listed three files.
- `git commit -m 'Define the learner problem and acceptance criteria'` created `d637293`. `git log -1 --stat` showed 60 insertions across the three files.
- `rg -n 'addProblem\(|dueQueue\(|review\(|^\| [1-5]\. ' docs/PLAN.md` found three scheduling signatures and five numbered acceptance checks.
- Only document checks apply at this stage. The Build and Test tasks in the plan are prospective.

## Stage 3 — Build

**Work.** Implemented the 1, 3, 7, 14, and 30-day scheduler, a browser dashboard with due and saved lists, and Hard and Easy ratings. Added localStorage persistence, JSON export, full-file validation, and confirmation before replacing records. The interface uses original canvas illustrations in `src/art.mjs` and local assets throughout.

**Codex features.** Used AGENTS.md and the plan to guide edits, applied file patches, and ran shell and Git commands. Confirmed the earlier history correction with the project owner before applying it.

**Model and effort.** The Build log records `gpt-6.3-astra`. Effort — not verified. The main risks were calendar arithmetic and losing saved data during a failed restore.

**Commands and results**

- `git status --short --branch` showed a clean starting tree. `git remote` listed no remotes. Read the brief, plan, instructions, and evidence with `cat`.
- Set repository-local `user.name` and `user.email` with `git config --local`. Both `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` returned the requested personal identity.
- A Python script used `git commit-tree` and `git update-ref` to correct author and committer metadata. It verified identical file trees before updating main. The Understand commit changed from `d637293` to `e4c078c`, and Plan from `3162c8d` to `a8ce1fb`.
- `node --check` passed separately for `src/schedule.mjs`, `src/data.mjs`, `src/app.mjs`, and `src/art.mjs`. Rechecked the app module after the last edit.
- Staged the scheduler and data layer, then the interface, with `git add`. Each `git diff --cached --check` passed. `git diff --cached --stat` showed two files and four files respectively.
- `git commit` created `9489067` for scheduling and backups and `d20c340` for the dashboard. `git log` confirmed the requested author and committer on all four commits.

Browser checks and the five acceptance tests are reserved for Stage 4.

## Stage 4 — Test

**Result.** All 14 Node tests passed. All five acceptance criteria also passed in headless Chrome using synthetic problems and two isolated browser contexts. The browser clock used March 1–3, 2027 at 00:15 in Asia/Kolkata to check local dates near midnight.

| Criterion | Automated coverage | Browser observation |
|---|---|---|
| 1. Record a solve | Trimmed titles, empty input, duplicate IDs, and tomorrow’s date | Blank input created no record. Saving “River forks” on March 1 scheduled March 2. |
| 2. Find due work | Oldest first, stable ties, and future exclusion | On March 3, the March 2 row appeared before the March 3 row. The March 4 row stayed out of the queue. |
| 3. Reschedule | All interval transitions, the 30-day cap, Hard resets, overdue reviews, leap day, and calendar boundaries | Easy on the overdue problem scheduled March 6. Hard on the other problem scheduled March 4. Both left the queue. |
| 4. Resume | Save and reload using in-memory storage | Closing and reopening the tab at the same origin restored all three records with identical stored values. |
| 5. Restore | Two-record round trip, format validation, corrupt storage, and failed writes | A downloaded JSON file restored both records in a fresh context. Cancelling replacement, malformed JSON, an invalid second interval, and a simulated quota error all preserved existing progress. |

**Browser evidence.** Inspected the [desktop queue](docs/evidence/desktop.png) and [375 px mobile queue](docs/evidence/mobile.png). The mobile page fit the viewport without horizontal scrolling. Chrome reported no uncaught page errors during the successful run.

**Codex features.** Used AGENTS.md, the repository plan, file patches, shell commands, local browser automation, screenshot inspection, and Git.

**Model and effort.** The Test log records `gpt-6.3-astra`. Effort — not verified. Fixed dates and isolated browser contexts made the five workflows reproducible.

**Commands and results**

- `git status --short --branch` showed a clean starting tree. `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` matched the requested personal profile.
- `node --version` returned v22.17.0. `node --test` ran [eight scheduling tests](test/schedule.test.mjs) and [six data tests](test/data.test.mjs) with 14 passes, zero failures, and zero skips.
- `TZ=Asia/Kolkata node --test --test-reporter=dot` and `TZ=America/New_York node --test --test-reporter=dot` each passed all 14 tests.
- `python3 -m http.server 8000 --bind 127.0.0.1` served the app after permission to bind the local port. Stopped it after browser verification.
- Ran a one-off `node -` script with the locally available Puppeteer 14.1.2 and Chrome 159. The first attempt stopped at an unsupported browser-context method. The retry used `createIncognitoBrowserContext()` and completed all five checks. Browser automation was separate from the committed Node suite.
- Copied both screenshots into `docs/evidence/`, verified their bytes against the originals, and removed the disposable profile and temporary JSON files.

## Stage 5 — Review

**Result.** The original 14 tests passed before review. I reproduced four browser failures with synthetic records, fixed them, and expanded the Node suite to 20 passing tests. The final Chrome run passed all five acceptance workflows and the additional checks below.

| Finding | Change and verification |
|---|---|
| A stale tab could overwrite another tab’s new problem before receiving its storage event. | Edits read the latest saved list. Web Locks serialize writes where supported. Chrome retained both problems during concurrent additions and a delayed storage event. Without Web Locks, the fresh read still works, but simultaneous writes can race. |
| After a storage read error, rating buttons could overwrite unreadable progress. | Clear stale rows and require confirmation to replace unreadable data. Chrome preserved the damaged value on cancellation and restored a valid backup after approval. A change during confirmation cancels replacement. |
| The queue stayed on yesterday’s date in an open tab. | Schedule a refresh at local midnight and recheck on focus and page restoration. A simulated March 1–2 rollover changed the due count from zero to one. |
| Adding a problem failed when `crypto.randomUUID` was unavailable. | Generate IDs with `crypto.getRandomValues`. Adding a problem succeeded with the former API disabled. |
| Invalid dates could enter the schedule. | Reject year zero, calendar overflow, an invalid queue date, and due dates on or before the recorded review. Added regression cases for these boundaries. |

**Security checks.** Inspected title rendering, backup parsing, storage writes and external resource use. Kept imported titles as text and verified that angle brackets displayed literally. Restricted page resources with a Content Security Policy. Added a 16 MiB import limit to bound file reads. Chrome rejected a file one byte over the limit and retained existing progress.

**Codex features.** Used AGENTS.md, source and Git diff inspection, patch editing, the shell, Node’s built-in runner and disposable Chrome contexts.

**Model and effort.** The Review log records `gpt-6.3-astra`. Higher effort was requested to trace concurrent edits and storage recovery. The selected level is not verified.

**Commands and results**

- `git status --short --branch`, `git ls-files`, `cat` and `rg` established the clean baseline and the code paths reviewed. `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` matched the requested profile.
- `node --test --test-reporter=spec` passed the original 14 tests. Five new checks initially failed, including three that required the new storage helpers. After fixes, 19 passed. A sixth regression test covered replacing a populated list with an empty backup.
- `node --test` passed 20 of 20 with no skips. `TZ=Asia/Kolkata node --test --test-reporter=dot` and `TZ=America/New_York node --test --test-reporter=dot` each passed all 20. `node --check src/app.mjs` and `git diff --check` passed.
- `python3 -m http.server 8000 --bind 127.0.0.1` served the local app. One-off `node -` scripts used Puppeteer and Chrome 159. The combined rerun passed after the scripts waited for asynchronous saves and brought each tab to the front before checking its UI. Stopped the server and removed the temporary profile and fixtures.

## Stage 6 — Document

**Work.** Wrote the [README](README.md) with local setup, the review workflow, a worked example for an overdue problem, backup and restore instructions, and the test command. Embedded the existing desktop and mobile screenshots and linked each to its full-size image.

**Codex features.** Used AGENTS.md, source inspection, the workspace shell, image viewing, file patches, and Git.

**Model and effort.** The Document log records `gpt-6.3-astra`. Effort — not verified. The task was to compare setup instructions and screenshots with the working dashboard.

**Commands and results**

- `git status --short --branch` showed a clean starting tree. `git ls-files` confirmed both screenshot paths. `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` matched the requested profile.
- `cat` and `tail` checked the app, project rules, and prior verification records. The README uses the local server command verified in Stages 4 and 5.
- `python3 --version` returned Python 3.10.2. `node --version` returned v22.17.0. `node --test` passed all 20 tests with zero failures and zero skips.
- A one-off `python3 -` check resolved all six distinct local README targets and verified both PNG files, image embeds, and full-size links.

## Stage 7 — Ship

**Published.** Created the [public GitHub repository](https://github.com/Tamimansari/RevisitDSA), pushed all eight existing commits, and enabled [RevisitDSA on GitHub Pages](https://tamimansari.github.io/RevisitDSA/) from the root of `main`. Added the live link to the README and repository homepage.

**Live verification.** The URL initially returned HTTP 404 during the first build. GitHub then reported the [deployment of 456b91a](https://github.com/Tamimansari/RevisitDSA/actions/runs/52359402160) as built. The dashboard displayed the local date and responded to switching between **All problems** and **Due now**.

**Codex features.** Used AGENTS.md, the plugin-management skill to check available GitHub capabilities, the in-app browser, shell commands, Git, GitHub’s API, and patch editing.

**Model and effort.** The Ship log records `gpt-6.3-astra`. Effort — not verified. Deployment checks compared the live files with the local source.

**Commands and results**

- `git status --short --branch`, `git ls-files`, `git log`, and `rg` checked the starting tree, tracked files, history, and potential credential patterns. `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` confirmed the requested commit identity.
- `node --test --test-reporter=dot` passed all 20 tests.
- The GitHub CLI was unavailable and SSH authentication failed. The signed-in browser and GitHub API confirmed the same owner, `Tamimansari`. Used the existing HTTPS sign-in with Python and `curl` to create the repository and configure Pages.
- `git remote add origin https://github.com/Tamimansari/RevisitDSA.git` and `git push -u origin main` published the local branch. `git rev-parse main origin/main` returned matching commit IDs.
- A Python check using `curl` verified HTTP 200 responses and byte-for-byte matches for `index.html`, `styles.css`, and all four JavaScript modules. Each module was served as `text/javascript`.

## Stage 8 — Automate

**Work.** Added the [Tests workflow](.github/workflows/tests.yml) for pushes and pull requests, with no branch or path filters. It uses the Ubuntu runner’s preinstalled Node.js, grants read-only access to repository contents, and runs the suite without installing packages.

**Codex features.** Used AGENTS.md, patch editing, the shell, Git, and the GitHub API to inspect Actions runs and job logs.

**Model and effort.** The Automate log identifies the GPT-6 family. The exact model and effort are not verified. Separate push and pull request runs tested both triggers.

**Commands and results**

- `git status --short --branch` showed a clean starting tree. `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` matched the requested profile.
- `node --test` passed all 20 tests locally on Node.js v22.17.0. `git diff --cached --check` passed before committing the workflow as `4b41599`.
- `git push -u origin ci/run-tests` triggered the [branch push run](https://github.com/Tamimansari/RevisitDSA/actions/runs/52361835383). Opening [pull request #1](https://github.com/Tamimansari/RevisitDSA/pull/1) triggered a separate [pull request run](https://github.com/Tamimansari/RevisitDSA/actions/runs/52361873666). Python and `curl` retrieved both job logs. Each reported Node.js v24.24.0, 20 passes, zero failures, and zero skips.
- `git switch main`, `git merge --ff-only ci/run-tests`, and `git push origin main` published the tested commit. GitHub marked the pull request as merged.

## Submission checks — 29 December 2026

**Codex features.** Used AGENTS.md, shell commands, Git, patch editing, the GitHub API, Actions logs, browser inspection, and the OpenAI docs skill.

**Model and effort.** The initial cleanup settings are not verified. For the subsequent manual review, the Codex chat settings showed `gpt-6.3-astra` with **High** effort. This review required comparing historical claims with the original records and checking the combined changes on `main`.

**Commands and results**

- `git log --reverse --format='%h %s' --stat` and a Python check matched the eight stages to all 11 original commits. [PR #2](https://github.com/Tamimansari/RevisitDSA/pull/2) contains the evidence corrections (`b883ad1`) and MIT license for Tamimansari (`07117c4`). Both GitHub test checks passed.
- Used Python and `curl` to post [the review request](https://github.com/Tamimansari/RevisitDSA/pull/2#issuecomment-8161126893). The GitHub Codex bot was unavailable and returned no review. The owner approved a manual review before merging.
- `bash -n` checked both workflow scripts. Five simulated HTTP and network cases passed. After `git push origin main` published `8ea7509`, a single GitHub API dispatch ran the [weekly live check](https://github.com/Tamimansari/RevisitDSA/actions/runs/52364255749) manually. The dashboard and `src/app.mjs` both returned HTTP 200. GitHub skipped issue creation.
- `git merge-base --is-ancestor 4b4159978e580a9d1d88ee4fdc55634894ddf916 origin/main` succeeded. `git push --force-with-lease=refs/heads/ci/run-tests:4b4159978e580a9d1d88ee4fdc55634894ddf916 origin --delete ci/run-tests` removed the merged branch. `git ls-remote --heads origin` confirmed its removal.
- On the PR branch, `git diff --exit-code 5e65a29 HEAD -- src test styles.css index.html` showed no app or test changes. `node --test` passed all 20 tests with zero failures, cancellations, or skips.

### Manual review and merge of PR #2

- The first revision omitted model details in the original logs. Compared `git show 5e65a29:EVIDENCE.md` with each stage commit and corrected the summary and stage notes in `093eeb0`. The [push](https://github.com/Tamimansari/RevisitDSA/actions/runs/52366143457) and [pull request](https://github.com/Tamimansari/RevisitDSA/actions/runs/52366152296) checks passed.
- Compared the license body with GitHub’s MIT template and verified the copyright holder. After `git merge --no-ff --no-commit 093eeb0`, `git diff --cached --stat` showed only `EVIDENCE.md` and `LICENSE`. The combined tree passed `git diff --cached --check` and all 20 tests with `node --test`.

## Problem tools | Plan

**Codex.** AGENTS.md, source inspection and Git. The chat showed `gpt-6.3-astra` with High effort for this pass. Planning focused on preserving saved work.

**Plan.** Add criteria 6 and 7. Reuse the storage update path for confirmed deletion and sample insertion, share link validation across entry and backups, then test cancellation, reloads and safe new tabs in Chrome.

**Checks.** `node --test` passed the original 20 tests. `rg -c '^[1-7]\. ' docs/PROBLEM.md` returned 7 and `git diff --check` passed.

## Problem tools | Build

**Codex.** Used file patches and shell checks with `gpt-6.3-astra` and High effort to keep confirmations safe across tabs. Added ID-based deletion, three local-date samples and optional links validated on entry, import and export. The existing security policy is unchanged.

**Checks.** `node --check` passed for `src/app.mjs`, `src/data.mjs` and `src/schedule.mjs`. `git diff --check` passed. `node --test` passed all 20 existing tests.

## Problem tools | Test

**Codex.** Used Node’s test runner and an isolated Chrome 159 session via the existing Puppeteer installation. The chat showed `gpt-6.3-astra` with High effort for cancellation and persistence checks.

**Results.** `node --test` passed 25 of 25, including five new tests. `python3 -m http.server 0 --bind 127.0.0.1` served the branch after loopback permission was granted. A one-off `node -` check initially read a dialog too soon and then assumed storage order matched the due queue. After waiting for confirmation and checking the rated ID, Chrome passed the sample, deletion, reload, link, export and import checks. Widths of 320, 375 and 1200 px had no horizontal overflow.

## Problem tools | Review

**Codex.** Used Git diff review, a Node probe and Chrome with `gpt-6.3-astra` and High effort to check link safety and compatibility. `node --input-type=module -` reproduced a failure without `URL.canParse` and allowed embedded user information. Switched to the URL constructor and rejected sign-in details before storage or export.

**Results.** The probe and `node --test` passed after the fix (25 tests, no failures or skips). A fresh `node -` Chrome run passed with `URL.canParse` disabled, including a check that unreadable storage disabled sample loading and remained intact. Compared the CSP with `git show main:index.html` and `diff` and found no change. `git diff --check main` passed. Stopped the loopback server and removed test files.

## PatternPath | 1. Plan

**Work.** Updated [the brief](docs/PROBLEM.md) and wrote [the v2 plan](docs/PLAN2.md). The design separates a solution’s step order from its prerequisite order and keeps legacy reviews schedulable without guessing techniques.

**Codex.** Used AGENTS.md, chat settings, source inspection, Markdown editing and Git. The chat reported `gpt-6.3-astra` with High reasoning effort. Planning focused on cycle handling, ranking ties and migration without loss of progress.

**Checks.** `git status -sb` and `git log -5 --oneline` identified the clean problem-tools baseline at `6c56ce8`. `git switch -c feature/patternpath` created a separate branch. A one-off `python3 -` document check mapped nine criteria to seven test groups, resolved the local plan links and matched the v1 storage key to `src/data.mjs`. `git diff --cached --check` passed. No application code or runtime tests were part of this stage.

## PatternPath | 2. Build

**Work.** Implemented ordered technique steps, local example problems, editable prerequisites, cycle detection, search, related problems, learning paths, one-new-technique suggestions and separate review schedules. Added version 2 JSON storage and import/export. The migration maps each v1 solve to one unclassified step with its previous schedule and leaves the original storage key intact.

**Codex.** Used AGENTS.md, [the v2 plan](docs/PLAN2.md), file patches, shell commands and Git. Chat settings showed `gpt-6.3-astra` with High effort for graph ordering, step identity and migration safeguards.

**Build checks.** `node --check` passed for all nine modules in `src/`. A one-off `python3 -` static check found 47 unique HTML IDs, resolved literal ID references and 49 local named imports, and confirmed the CSP matched the previous commit. `git diff --cached --check` passed. Runtime migration checks, automated tests and browser verification are reserved for Test. The optional SVG graph remains deferred.

## PatternPath | 3. Test

**Work.** Added 26 Node tests across [graph and step behaviour](test/patternpath.test.mjs) and [migration and storage](test/migration.test.mjs). Used invented records, fixed calendar dates and in-memory storage for the nine [acceptance criteria](docs/PROBLEM.md). No app changes or installs.

**Codex.** Used AGENTS.md, [the test plan](docs/PLAN2.md), shell commands, Git and one-off browser automation. Chat settings reported `gpt-6.3-astra` with High effort for graph edge cases, calendar boundaries and storage races.

**Automated results.** `node --test` passed 25/25 before the additions and 51/51 afterward on Node v22.17.0, with zero failures or skips. `TZ=Asia/Kolkata node --test --test-reporter=dot` and `TZ=America/New_York node --test --test-reporter=dot` both passed. Coverage includes cycle diagnostics, ordering and ranking ties, linked problems, review intervals, cancellation, stale writes and quota failures.

**Migration.** In disposable Chrome profiles, the same linked and unlinked v1 solves migrated identically from localStorage and a JSON file. Classification preserved the schedule across two reloads and left v1 untouched. Empty imports, corrupt storage recovery, canceled replacements and malformed, oversized or cyclic files behaved as planned. A downloaded v2 backup restored the saved library exactly.

**Browser checks.** Served locally with `python3 -m http.server 0 --bind 127.0.0.1` and ran `node -` scripts with existing Puppeteer and Chrome 159. Fixed a selector helper in the harness and reran a stalled two-tab check with explicit tab focus. Verified search, sample append, deletion, relationships, paths, suggestions, graph edits, repeated-step reorder, ratings, simulated midnight and focus refresh, and stale-editor protection. Keyboard actions worked and checked layouts had no horizontal overflow at 320, 375 and 1200 px. Literal text, unsafe URL rejection and new-tab opener/referrer isolation passed. No page errors or external page requests appeared on successful runs. `diff` against the CSP in `git show 6c56ce8:index.html` found no change. Stopped the server and removed disposable profiles and backups.

## PatternPath | 4. Review

**Review request.** `git ls-remote --heads origin` confirmed that the base of this work was still separate from main. After `git push -u origin feature/patternpath`, I opened [PR #4](https://github.com/Tamimansari/RevisitDSA/pull/4) against the branch for open PR #3 and posted [@codex review](https://github.com/Tamimansari/RevisitDSA/pull/4#issuecomment-8196227331). Public GitHub API checks with `node -` showed successful [push](https://github.com/Tamimansari/RevisitDSA/actions/runs/52589513117) and [PR](https://github.com/Tamimansari/RevisitDSA/actions/runs/52589752186) runs for `6602022`. No bot response or review appeared before the review commit.

**Local findings and fixes.** Used AGENTS.md, the acceptance criteria, Git diff inspection, Node probes and the in-app browser. Chat settings reported `gpt-6.3-astra` with High effort for graph consistency, migration failures and delayed writes across tabs.

- `node --input-type=module -` reproduced reversed prerequisites in “Practice first” and two sample techniques resolving to the same ID. Suggestions now use learning-path order. Sample loading reserves seed IDs and explains conflicting renames.
- Full storage blocked access to valid v1 progress. The app now offers export with a warning and retries migration from the intact v1 snapshot.
- A canceled save waiting for a Web Lock could overwrite a title and reset the original due date when another problem opened. Closing the dialog now aborts the request and each submission captures its own problem.

**Verification.** `node --test test/patternpath.test.mjs` first showed two failures and `node --test test/migration.test.mjs` showed one quota failure. Both suites passed after fixes. Temporary `python3 -u -` loopback fixtures verified quota recovery and reproduced the two-tab reset. A cached module interrupted the first rerun. On a fresh port with caching disabled, canceling preserved both schedules and the next edit survived reload. Removed test records and stopped all temporary servers.

**Results.** `node --test` passed 51/51 before review and 54/54 afterward, with no skips or failures. `TZ=Asia/Kolkata node --test --test-reporter=dot` and `TZ=America/New_York node --test --test-reporter=dot` passed. `node --check` passed for all nine source modules. `git diff --check feature/problem-tools` passed and the CSP matched the base branch.

## PatternPath | 5. Document

**Work.** Rewrote the [README](README.md) with setup, a four-problem walkthrough, step reviews, backups, v1 migration and testing. Added a desktop [learning path](docs/evidence/patternpath-path.jpg) and mobile screenshots of [What next](docs/evidence/patternpath-next.jpg) and [Step reviews](docs/evidence/patternpath-steps.jpg). Kept the original RevisitDSA screenshots for the earlier evidence.

**Codex.** Used AGENTS.md, source inspection, the in-app browser, viewport controls, Markdown editing and Git. The chat reported `gpt-6.3-astra` with High effort. I checked the walkthrough against the ranking rules and distinguished same-origin migration from manual replacement.

**Browser checks.** `python3 -m http.server 8000 --bind 127.0.0.1` served the dashboard at the documented address. A temporary `python3 -u -` loopback fixture used the app’s own sample and scheduling functions on a separate origin. Verified the Fog Limit path, Harbor Tiles ranking and two independent review controls. Removed the sample records, restored the viewport and stopped both servers. `file docs/evidence/patternpath-*.jpg` reported one 1280 × 1168 JPEG and two 390 px wide JPEGs.

**Results.** `node --test` passed 54/54 with no failures or skips on Node.js 22.17.0. A one-off `python3 -` check resolved all nine unique local README targets and verified three captioned images with matching full-size links. `git ls-remote --heads origin feature/patternpath` returned `d5e284b`. A `curl` check of the existing Pages link returned HTTP 200. No deployment was performed.

## PatternPath | 6. Ship

**Release.** `git fetch origin` and `git push origin feature/patternpath` published documentation commit `4d3ee53`. Merged [PR #3](https://github.com/Tamimansari/RevisitDSA/pull/3) first as `4bb14bf`. Changed [PR #4](https://github.com/Tamimansari/RevisitDSA/pull/4) from `feature/problem-tools` to `main` through GitHub’s API, then merged it as `708c495`. Python’s HTTPS client could not verify the certificate, so the base update used system `curl` with certificate verification. GitHub confirmed both merges into `main`.

**Checks.** Used `git merge --no-ff --no-commit` for each branch, inspected `git diff --cached --stat` and ran `git diff --cached --check`. Both staged trees matched their respective PR heads. `node --test` passed 25/25 on the first merge and 54/54 on the second. Each `git push origin main` triggered the existing Pages workflow. GitHub canceled the intermediate Pages run when the PatternPath release superseded it.

**Codex.** Used AGENTS.md, chat settings, Git, GitHub API queries, shell commands and the in-app browser. The chat reported `gpt-6.3-astra` with High effort for the stacked merges and for distinguishing a successful HTTP response from a verified release.

**Deployment pending.** At 17:54 UTC on 30 December 2026, GitHub’s REST API via `curl` reported the [Pages run for 708c495](https://github.com/Tamimansari/RevisitDSA/actions/runs/52802778634) and [main tests](https://github.com/Tamimansari/RevisitDSA/actions/runs/52802779505) as queued. The Pages job log showed it was waiting for a runner. A Node `fetch` of the [public URL](https://tamimansari.github.io/RevisitDSA/) returned HTTP 200 with the old title `RevisitDSA · Review dashboard`. Updated the README download instructions to use the default branch.

**Release recheck.** At 18:12 UTC, `git fetch origin main` confirmed the remote head was `708c495`. The Pages build still had no runner. A Node script using `fetch` and `Buffer.equals` compared 11 public runtime files against the release. Only `src/art.mjs` matched. Five files differed, including the homepage, and five returned HTTP 404 (`editors.mjs`, `graph.mjs`, `seed.mjs`, `ui.mjs` and `views.mjs` under `src/`). Live PatternPath verification remained pending at that check. Local `node --test` passed all 54 tests with no skips or failures.

**Pages follow-up.** `git push origin main` published `c9febc0`. GitHub replaced the previous run with [this Pages build](https://github.com/Tamimansari/RevisitDSA/actions/runs/52810475264/job/163470652405). The GitHub API showed no pending approvals at 18:17 UTC. At 18:20 UTC the browser still displayed `RevisitDSA · Review dashboard`. At 18:25 UTC on 30 December 2026 the build was waiting for an `ubuntu-latest` runner. The same 11-file comparison found one match, five differences and five HTTP 404s. `git diff --exit-code 708c495 HEAD -- index.html styles.css src` confirmed the release files were unchanged. `node --test` passed 54/54 locally. Live PatternPath verification remains open.
