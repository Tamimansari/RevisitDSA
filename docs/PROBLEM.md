# PatternPath problem brief

## Who needs this

A learner can remember how to search a grid but forget how to turn that search into a feasibility check. Rating the whole problem Hard hides the part they already know. A list of bookmarks also gives little guidance on what to practice before trying a harder problem.

PatternPath extends RevisitDSA by showing which steps need review, which techniques a target depends on, and which problem adds one new technique.

## Scope

One learner keeps a local library of solved problems and planned targets. Each problem has an ordered explanation in the learner’s own words. An editable technique graph supplies prerequisites. Separate problem links describe similarities and progression.

Use plain HTML, CSS and JavaScript with browser storage and JSON backups. Keep the existing content security policy. No backend, dependencies, remote assets, platform lookups, scraped statements or hosted solutions. A user can explicitly open a saved web link. A simple SVG graph is optional. Every core task must work without it.

## Acceptance criteria

1. **Describe a problem.** Save a title, platform, difficulty, optional HTTP(S) link, solved or planned status, and one or more ordered steps. Each step pairs a technique with a short note. Reordering two steps keeps each note and review history with its step, even when both use the same technique.
2. **Edit prerequisites.** Start with an editable list that includes Binary search before Binary search on the answer, and BFS before Shortest path on a grid. Changes survive reload. Reject a missing prerequisite, self-edge or cycle without changing the saved graph. Identify the techniques in a cycle.
3. **Find and connect problems.** Case-insensitive search matches a title, technique name or step note. A related result shows the matching steps on both problems. Support manual “easier version of”, “builds on” and “variant of” links, including between problems with no shared step. Show each related problem once.
4. **Plan for a target.** Include every target technique and its transitive prerequisites once, before dependent techniques. List the learner’s solved problems and matching steps for each technique. Flag any technique without solved practice. Exclude unrelated branches.
5. **Choose what comes next.** If the learner has only practiced BFS, suggest a planned problem using BFS and Shortest path on a grid. Name the new technique. Exclude solved problems and candidates adding zero or multiple techniques. Explain an empty result.
6. **Review individual steps.** Newly solved steps are due tomorrow. Show due and overdue steps oldest first. Rating one due step Hard resets it to one day. Easy advances along 1, 3, 7, 14 and 30 days from the actual review date. Other steps keep their schedules across reloads.
7. **Keep existing work.** Import valid RevisitDSA v1 backups with or without links. Preserve IDs, titles, links and review dates without inventing techniques. A v2 export and restore retains step order, schedules, graph edits and manual links. Cancelled, invalid or failed imports leave prior data intact.
8. **Try examples and remove records safely.** Offer a small invented sample pack without requiring a network connection. Confirm before appending to a populated library or deleting a problem. Cancellation changes nothing. Deletion removes only the selected problem and its incident links. Other records survive reload.
9. **Keep content local.** Display entered and imported text literally. Reject invalid or unsafe links before saving. Open accepted links in a new tab with `rel="noopener noreferrer"`. Loading, searching, planning and reviewing make no external requests.
