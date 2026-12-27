# RevisitDSA implementation plan

## File layout

| Path | Responsibility |
|---|---|
| `index.html`, `styles.css` | Accessible title form, due queue with Hard/Easy buttons, saved list, and backup controls. |
| `src/schedule.mjs` | Pure scheduling functions and local-calendar date arithmetic. |
| `src/data.mjs` | Versioned JSON validation, backup serialization, and storage reads and writes. |
| `src/app.mjs` | Supply IDs and today’s local date, handle browser events and files, and render titles as text. |
| `test/schedule.test.mjs`, `test/data.test.mjs` | Built-in Node tests using fixed dates and in-memory storage. |

## Problem record

| Field | Meaning |
|---|---|
| `id` | Stable, unique, nonblank string supplied by the caller. |
| `title` | Trimmed, nonblank string. Different records can share a title. |
| `intervalIndex` | Integer 0–4 selecting 1, 3, 7, 14, or 30 days respectively. |
| `dueDate` | Next review date as a valid local calendar date in `YYYY-MM-DD` format. |
| `lastReviewed` | Actual date of the most recent review in the same format, or `null` until the first rating. |

## Scheduling contracts

All three functions take explicit inputs, leave their arguments untouched, and return arrays of problems. The browser supplies `today` from local date components. Add calendar days across month, year, and daylight-saving boundaries.

- `addProblem(problems, id, title, today) → Problem[]` appends a trimmed title at index 0, due tomorrow, with `lastReviewed = null`. Reject an empty title or duplicate ID.
- `dueQueue(problems, today) → Problem[]` selects `dueDate <= today` and sorts oldest due first. Keep input order for ties.
- `review(problems, id, rating, today) → Problem[]` updates the matching due record. For `hard`, set the index to 0. For `easy`, advance one step, capped at 4. Set `lastReviewed` to today and `dueDate` to today plus the new interval. Reject unknown IDs, future-due records, and unsupported ratings.

## Persistence and backup

Use one localStorage key, `revisitdsa.v1`, and one format for storage and export: `{"version":1,"problems":[]}`. A missing key starts an empty list. An unreadable value shows a recovery message and remains intact until explicit restore.

Download the current document as JSON. On import, parse the full file and validate the version, array, required fields, types, unique IDs, index bounds, and real calendar dates. Reject the entire import if any row fails. For a valid import into a populated list, show the record counts and confirm replacement. For every change, persist the candidate document in one write before updating the UI. Cancellation or a failed write preserves the prior list.

## Build order

1. Implement date helpers and the three scheduling functions.
2. Implement storage and backup handling with a shared validator.
3. Build the single-screen form, queue, saved list, and backup controls.
4. Connect add, review, import, and export. Show validation errors and recalculate the queue on open, on focus, and after each save.

## Acceptance checks for Test

| Criterion | Test and expected result |
|---|---|
| 1. Record a solve | On March 1, add a padded title. Expect one trimmed record at index 0, due March 2, with no prior review. Whitespace-only input leaves the list unchanged. |
| 2. Find due work | Supply dates March 6, 5, and 4. On March 5 expect only the March 4 and 5 IDs, in that order. |
| 3. Reschedule | Rate an overdue index-1 record on March 10. Easy yields index 2, due March 17. Hard yields index 0, due March 11. Both record March 10 as the review date. Check every step, the 30-day cap, and a daylight-saving boundary. |
| 4. Resume | Load a due fixture in a disposable profile, add another record, rate the due one, then close and reopen the same origin. Compare all five fields for both records. |
| 5. Restore | Export two records and restore into an empty profile. Expect identical records. Try malformed JSON and a valid first row followed by an index of 5. Expect an error and identical previous storage. Check cancellation and write failure too. |

Run `node --test` for pure functions and storage checks during Test. Exercise browser persistence and backup at the local origin specified in AGENTS.md.
