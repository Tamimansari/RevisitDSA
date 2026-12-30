# PatternPath implementation plan

[Acceptance criteria](PROBLEM.md) define the release. [The original plan](PLAN.md) describes RevisitDSA v1. This is a design for the next stages. The app still runs v1.

## Product decisions

Keep two orders separate. A problem’s steps describe the sequence used to solve it. The learning path orders techniques by prerequisite, even when the first solution step uses an advanced technique. Editing one order must never rewrite the other.

A **planned** problem is a target. A **solved** problem supplies evidence of practice. Count a technique as known once it appears in a solved step. A Hard rating changes review timing only. Do not infer knowledge from prerequisite edges, links, unclassified steps or merely loading examples.

## Version 2 document

Persist one JSON document under `patternpath.v2`. Export that same validated document. Use opaque, stable string IDs, never titles or array positions, as references. IDs must be unique within each collection and step IDs within their problem.

| Record | Fields and invariants |
|---|---|
| Library | `version: 2`, `techniques[]`, `problems[]`, `relations[]`. No cached search results, suggestions or inferred edges. |
| Technique | `id`, unique trimmed `name` ignoring case, `prerequisiteIds[]` containing distinct existing technique IDs. A prerequisite points to its dependent when traversing forward. |
| Problem | `id`, nonblank `title` and `platform`, optional `link`, `difficulty` (Easy, Medium, Hard), `status` (planned or solved), ordered nonempty `steps[]`. Duplicate titles are valid. Allow “Unspecified” for legacy platform and difficulty values. |
| Step | `id`, `techniqueId`, trimmed nonblank `note` of at most 280 characters, `review`. A technique can recur. Reserve a null technique and empty note for the single unclassified step of a migrated solve. |
| Review | Null while planned. Each solved step has `intervalIndex` (integer 0–4), `dueDate` and nullable `lastReviewed`. Use real local calendar dates in YYYY-MM-DD form. A recorded review must precede its due date. |
| Manual relation | `fromId`, `toId` and `type` of `easierVersionOf`, `buildsOn` or `variantOf`. Both endpoints must exist and differ. Reject duplicate triples. |

Trim inputs and retain only declared fields. Store original titles, metadata, links and brief personal notes. No problem statement field or automatic link previews. Use the current HTTP(S) validator, reject embedded credentials and render text through DOM text nodes. Keep the existing CSP and local assets. Only a user click opens a link, with a new tab and `noopener noreferrer`.

### Editing and examples

- Rename techniques by ID. Block removal while referenced by a step or prerequisite and show what must change first. Validate the entire candidate graph before saving. Seed only on first use or v1 migration so deleted defaults stay deleted.
- Keep step IDs on reorder and note edits. New steps on a solved problem start tomorrow. Changing the technique resets that step’s schedule, except for the first classification of a migrated step. Confirm destructive removal of reviewed steps. Marking a planned problem solved initializes its steps together.
- A confirmed problem deletion also removes incident manual relations in the same write. Recompute derived views immediately. Confirm before adding samples to a nonempty library. Append with fresh IDs and leave existing records alone. Resolve seed techniques by ID, then name. If a required technique was removed, explain what is missing instead of silently undoing edits.
- Ship an editable technique list including **BFS → Shortest path on a grid**, **Binary search → Binary search on the answer** and **Feasibility check → Binary search on the answer**. Other root techniques have no prerequisites.

Offer these original examples as planned targets on the local platform “Practice”. Label the pack clearly and invite the learner to mark an example solved after trying it. This avoids counting examples as personal progress.

| Example | Difficulty | Steps in solution order |
|---|---|---|
| Lantern Rings | Easy | BFS — visit lamps one layer at a time. |
| Harbor Tiles | Medium | BFS — queue adjacent tiles once. Shortest path on a grid — count layers to the pier. |
| Signal Dial | Easy | Binary search — halve the range of dial settings. |
| Fog Limit | Hard | Binary search on the answer — try a visibility threshold. Feasibility check — test whether the pier is reachable. BFS — explore only visible tiles. |

## Migration and persistence

1. **Startup.** Prefer an existing v2 document, including an intentionally empty one. If absent, read `revisitdsa.v1` on the same origin. If both are missing, start with the built-in technique graph and no problems. Never fall back from corrupt v2 to stale v1. Offer explicit recovery and keep unreadable data intact.
2. **Decode.** Retain the 16 MiB file limit. Dispatch by numeric version. Validate every v1 row using the existing ID, title, optional URL, index and calendar checks. Reject unsupported versions. Use the same migration for file imports and first launch.
3. **Map v1.** Start with the seed graph and no manual relations or example problems. Preserve each problem’s ID, title and optional link. Set status to solved, platform and difficulty to “Unspecified” (a legacy value). Give it one step with a stable ID scoped to the problem, null technique and empty note. Copy the original index, due date and last review exactly. Show “Needs classification” and keep it reviewable. Do not treat it as a graph node. Let the learner assign a technique and note without losing the schedule.
4. **Validate before writing.** Check v2 structure, unique IDs, step order, review invariants, references, URL safety, relation types and graph acyclicity. Reject the complete candidate on any error. A migrated backup replaces the technique graph as well as problems, so show counts and confirm replacement of existing work, including a customized graph with zero problems.
5. **Commit once.** Use the existing Web Locks approach where available. Re-read current storage for edits and compare snapshots after confirmation. Abort on intervening changes, cancellation or quota failure. Write v2 once before refreshing the UI. Keep v1 untouched as a fallback copy. Never re-import it on subsequent v2 loads. Refresh other tabs from storage events. If the origin changes, transfer by JSON file.

## Algorithms and ranking

**Search and related problems.** Normalize query and searchable text by trimming and lowercasing. Use literal substring matching across title, technique names and notes. Show each problem once with the matching field. A blank query restores the list. Build an in-memory technique-to-problem index retaining step positions and notes. For a selected problem, union its index matches with incident manual links, omit itself and group by neighbor ID. Show both step numbers and notes for each shared technique, including repeated occurrences. Count a shared technique once for ranking. Show directed links from each end with inverse labels, for example “builds on” versus “is a prerequisite problem for”. Store a variant in canonical ID order and display it symmetrically. Rank explicit links first, then more distinct shared techniques, then title and ID. Manual links never impose technique prerequisites.

**Learning path.** Walk backward from the target’s distinct technique IDs to collect the transitive prerequisite closure. Build prerequisite-to-dependent adjacency and in-degrees within that set. Run Kahn’s topological sort, taking the alphabetically first ready technique each time, breaking ties by ID. Emit each node once. If nodes remain, trace a back edge in the remaining graph to show a concrete cycle. Reject the candidate instead of presenting a partial order. Run the same check over all nodes on every graph edit and import, including disconnected components. For each emitted technique list solved problems and matching steps from the index, or mark a practice gap. An unclassified target prompts for classification.

**What next.** Let K be the distinct classified techniques from solved problems. For each planned problem, subtract K from its distinct step techniques. Keep exactly one new technique, even if it appears in several steps. Show its name. Count missing transitive prerequisites for that technique, excluding the technique itself. Rank ready problems first, then fewer missing prerequisites, more distinct known techniques reused, lower difficulty, title and ID. Clearly flag blocked candidates and link to their learning paths. If none qualify, explain the rule and offer the library. With no solved history, a single-technique root is a valid starting point.

**Step reviews.** Address a step by problem ID and step ID. Queue only solved steps due on or before today. Sort by due date, problem title, problem ID and step position. Hard resets to index 0. Easy advances one index, capped at 4. Count 1, 3, 7, 14 or 30 calendar days from the actual rating date. Reject missing or future steps and invalid ratings. Preserve all siblings. Refresh the queue across midnight and on focus.

**Worked check.** After solving only Lantern Rings, Harbor Tiles ranks ahead of Signal Dial because it reuses BFS. Both introduce one new technique. Fog Limit introduces two and is excluded. Its path is BFS → Binary search → Feasibility check → Binary search on the answer. Only BFS has solved practice. Solving Signal Dial fills the Binary search gap without changing Fog Limit’s step order.

## Build sequence

1. Extend `src/data.mjs` and `src/schedule.mjs` for v2 validation, migration and step reviews. Keep the existing storage protections.
2. Add local seed data and pure graph, search and ranking functions. Derive results from the validated library, with no service calls.
3. Connect the editor, technique list, problem detail, target path, suggestions and due queue in `index.html`, `styles.css` and `src/app.mjs`. Use keyboard-accessible move controls and readable lists. Keep the old backup controls.
4. Defer the optional SVG graph until the core flows pass. If added, use local SVG elements with text labels and retain the equivalent list view.

## Test list for the Test stage

Use `node --test` with fixed dates, invented records and in-memory storage. Check the UI in an isolated browser profile at desktop and mobile widths. These checks are planned, not results.

| Criteria | Cases and expected observations |
|---|---|
| 1, 6 | Reorder repeated techniques, edit notes and rate just one step. IDs and sibling dates survive reload. Reject blank fields, missing techniques, excessive notes and empty step lists. |
| 2, 4 | Check a chain, diamond, tied ready nodes, unrelated branch and repeated target technique. Each prerequisite appears once before its dependents. Reject self-links, dangling IDs, disconnected cycles and cyclic imports without changing storage. |
| 3 | Search mixed-case title, technique and note fragments. Test empty search, repeated matches, inverse labels, symmetric variants, manual-only neighbors and removal of stale shared matches after edits. |
| 4, 5 | Run the worked example. Verify solved practice, gaps, empty history, zero versus one versus two new techniques, repeated steps, blocked candidates, tie-breaking and no results. |
| 6 | Test first solve, overdue Hard and Easy, 30-day cap, leap day, daylight-saving changes, midnight refresh and rejection of future or deleted steps. |
| 7 | Migrate linked, unlinked, empty and overdue v1 files and storage. Classify a migrated step and reload twice. Verify no duplicates, preserved dates and a complete v2 round trip. Try malformed JSON, duplicate IDs, unknown versions, quota errors, cancellation and cross-tab changes. |
| 8, 9 | Exercise sample append and cancellation, same-title deletion and incident-link cleanup. Check literal markup, unsafe URLs, opener and referrer isolation, keyboard use, mobile wrapping, unchanged CSP and no external requests. |
