# PatternPath

PatternPath helps you choose which coding problem to try next and which step to review today. Break a solution into techniques, see what a target problem requires, and practice the parts you find difficult.

The app runs entirely in your browser using plain HTML, CSS and JavaScript. It needs no account, API key, package installation or build step.

## Run locally

Download or clone the [`feature/patternpath` branch](https://github.com/Tamimansari/RevisitDSA/tree/feature/patternpath). From the folder containing `index.html`, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [PatternPath on your computer](http://127.0.0.1:8000/) in a modern browser. Press **Ctrl+C** in the terminal to stop the server.

## Try the sample library

1. Select **Load sample problems**. All four examples start as **Planned**. If you already have problems, confirm to append the examples.
2. Open **Lantern Rings** and choose **Mark solved** after practicing it. PatternPath now counts breadth-first search (BFS) as practiced.
3. Open **What next** to see planned problems that add exactly one new technique. With only Lantern Rings solved, **Harbor Tiles** ranks first because it reuses BFS and adds **Shortest path on a grid**. Blocked suggestions list missing prerequisites.
4. Return to **Library** and open **Learning path** for **Fog Limit**. Its solution starts with binary search on the answer, but the path puts binary search and a feasibility check first. Each technique shows matching solved steps or a **Practice gap**.

## Build your own library

| Task | How to do it |
| --- | --- |
| Record a problem | Select **Add problem**. Enter a title, platform, difficulty and status. Optionally add an HTTP or HTTPS link without sign-in details. |
| Describe your solution | Add one or more ordered steps. Choose a technique and write a note of up to 280 characters in your own words. Leave out problem statements. Use the arrows to reorder steps without losing their schedules. |
| Edit prerequisites | Open **Techniques** to add or edit a technique and pick its prerequisites. PatternPath identifies cycles and rejects the change. |
| Find connections | Search by title, technique or note. Open **Related** to compare shared steps or link problems as **Easier version of**, **Builds on** or **Variant of**. Manual links leave the prerequisite order unchanged. |
| Remove a problem | Open it, select **Delete** and confirm. Its steps, reviews and links to other problems are removed. Other problems remain. |

## Review individual steps

Newly solved steps are due tomorrow. **Step reviews** lists due and overdue steps, oldest first. Recall each step, then rate it independently. Editing a note keeps the schedule. Changing a classified step’s technique resets that step’s schedule.

- **Hard** schedules that step for tomorrow.
- **Easy** advances one interval along **1 → 3 → 7 → 14 → 30 days**, capped at 30.

Intervals start on the day you actually review. For example, if both steps of Harbor Tiles are due for the first time on Monday, rating BFS **Easy** schedules it for Thursday. Rating the grid step **Hard** brings it back on Tuesday.

## Screenshots

The desktop learning path shows where Lantern Rings provided practice and which techniques are still gaps.

[![Fog Limit learning path with BFS practiced and three gaps](docs/evidence/patternpath-path.jpg)](docs/evidence/patternpath-path.jpg)

| What next after Lantern Rings | Step reviews after solving Harbor Tiles |
| --- | --- |
| [![Harbor Tiles ranks above Signal Dial on mobile](docs/evidence/patternpath-next.jpg)](docs/evidence/patternpath-next.jpg) | [![Independent Hard and Easy ratings for the two Harbor Tiles steps on mobile](docs/evidence/patternpath-steps.jpg)](docs/evidence/patternpath-steps.jpg) |

## Backups and RevisitDSA v1 migration

PatternPath saves your library in `localStorage`. Use the same browser profile, protocol, hostname and port to return to it. Switching from `127.0.0.1` to `localhost` opens separate storage.

- **Export** downloads `patternpath-backup.json` with your problems, ordered steps, schedules, techniques and manual links. Back up before clearing browser data or switching devices.
- **Import** accepts validated v1 or v2 JSON files up to 16 MiB. **Confirming replaces the entire library, including the prerequisite graph.** Even an empty backup can replace existing work. Cancel to keep your current library.

### Moving from v1

On first launch, if `patternpath.v2` is absent, PatternPath reads `revisitdsa.v1` from the same browser storage and leaves the original intact. If you practiced on [GitHub Pages](https://tamimansari.github.io/RevisitDSA/) or another device, export there and import the file into your local library.

Each old solve keeps its ID, title, optional link and review schedule as one reviewable step labeled **Needs classification**. Select **Classify steps**, assign a technique and add a note. That first classification preserves the schedule and makes the step count toward learning paths and suggestions.

If storage is full during migration, export a backup before freeing space, then reload to retry.

## Run the tests

Run the built-in Node.js test runner from the repository root. The server can stay off. This version was checked with Node.js 22.17.0.

```sh
node --test
```

The suite covers [paths and recommendations](test/patternpath.test.mjs), [migration and storage safeguards](test/migration.test.mjs), [scheduling](test/schedule.test.mjs) and [v1 backups](test/data.test.mjs). See the [acceptance criteria](docs/PROBLEM.md) and [evidence log](EVIDENCE.md) for browser checks and results.
