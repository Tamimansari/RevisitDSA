# RevisitDSA

RevisitDSA helps you decide which data structures and algorithms problems to practice again. Save a title after solving a problem, then rate how easily you recalled the solution at each review. The app uses spaced repetition to schedule your next attempt.

[Open RevisitDSA on GitHub Pages](https://tamimansari.github.io/RevisitDSA/)

If you practiced locally, use **Export** on your local dashboard and **Import** on the live site to bring your progress across.

## Setup and local use

RevisitDSA runs in a modern browser using plain HTML, CSS, and JavaScript. All assets are local. You can run the app without installing packages, creating an account, or configuring API keys.

1. Download and extract the project or clone the repository. Open a terminal in the folder containing `index.html`.
2. Start a local static server with Python 3 (tested with Python 3.10.2).

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

3. Open [RevisitDSA in your browser](http://127.0.0.1:8000/). Press **Ctrl+C** in the terminal when you’re finished.

## How reviews work

1. Enter a title under **Add a solved problem** and select **Add problem**. Your first review is due tomorrow. Open **All problems** to see the new entry and its due date.
2. Start each practice session in **Due now**. The queue shows overdue problems first, followed by problems due today. It refreshes at local midnight.
3. Try solving a due problem again, then choose **Hard** or **Easy**. Each button shows how long you’ll wait before seeing it again.

**Hard** resets the interval to one day. **Easy** moves one step along **1 → 3 → 7 → 14 → 30 days**, staying at 30 once you reach it.

Intervals start on the day you actually review. For example, if you revisit an overdue problem on March 10 at the 3-day interval, **Easy** schedules March 17 and **Hard** schedules March 11.

## Screenshots

Both views show the same sample session with two problems due and one upcoming.

| Desktop | Mobile |
| --- | --- |
| [![Desktop dashboard with two due problems and their rating buttons](docs/evidence/desktop.png)](docs/evidence/desktop.png) | [![Mobile queue with Hard and Easy below each problem](docs/evidence/mobile.png)](docs/evidence/mobile.png) |

## Save and restore progress

Progress lives in your browser’s `localStorage`. Return with the same browser profile, address, and port to see your list. For example, switching between `127.0.0.1` and `localhost` opens separate storage.

- **Export** downloads your complete list and review dates as `revisitdsa-backup.json`. Save a copy before clearing site data or switching devices.
- **Import** accepts a RevisitDSA JSON backup up to 16 MiB. The app validates the file and asks before replacing existing progress. **Confirming replaces the entire list**, including when the backup is empty. Cancelling or selecting an invalid file preserves your saved list.

If your browser lacks Web Locks support, edit in one tab at a time to avoid conflicting saves.

## Run the tests

From the project root, use Node.js (tested with v22.17.0). The built-in test runner works independently of the local server.

```sh
node --test
```

The 20 tests cover [scheduling and calendar boundaries](test/schedule.test.mjs) and [storage, backup validation, and recovery](test/data.test.mjs). The [evidence log](EVIDENCE.md) records separate browser checks for the five [acceptance criteria](docs/PROBLEM.md).
