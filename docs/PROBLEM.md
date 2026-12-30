# RevisitDSA problem brief

## Who needs this

A learner practicing data structures and algorithms can solve a problem today and forget the approach a week later. When they sit down for a short practice session, they need to know which problems to revisit and when to try each one again.

## What exists today

A bookmark keeps a problem link handy. A spreadsheet can hold a title and a next-review date, but the learner has to choose and update that date. RevisitDSA starts as a new project. Its job is to turn one signal after each review — how hard recall felt — into the next review date.

## Scope

One learner records titles for problems they have solved, opens a queue of due reviews, and rates each review Hard or Easy. The app stores progress in this browser and supports manual transfer or backup through a JSON file. Dates follow the learner’s local calendar.

Accounts, cloud sync, notifications, coding-platform integrations, problem statements, solution hosting, and code execution are outside this release.

## Acceptance criteria

1. **Record a solve.** Given a nonblank title entered on March 1, saving it creates one problem with a first review due March 2. A blank or whitespace-only title creates no record.
2. **Find due work.** On March 5, the queue includes problems due March 4 and March 5, oldest due first. A problem due March 6 stays out of the queue until that date.
3. **Reschedule a review.** The interval ladder is 1, 3, 7, 14, and 30 days. Easy advances one step, up to 30. Hard resets to 1. Count from the actual review date. For example, reviewing an overdue 3-day problem on March 10 makes it due March 17 for Easy or March 11 for Hard.
4. **Resume in the same browser.** After adding and reviewing a problem, closing and reopening the app at the same origin restores its title, interval, and due date from localStorage.
5. **Restore a backup.** Exporting two problems and importing the JSON into an empty browser profile restores both titles, intervals, and due dates. Importing malformed JSON or a record with an invalid interval reports an error and preserves all existing records.
6. **Try samples and delete a problem.** Load three invented problems due yesterday, today and tomorrow. An empty list needs no prompt. A populated list requires confirmation before appending samples. Confirming Delete removes only the selected ID, even with duplicate titles. Cancelling either action leaves progress unchanged. Reloading retains confirmed changes.
7. **Keep an optional problem link.** A valid HTTP or HTTPS link opens in a new tab with `rel="noopener noreferrer"` and survives review, export and import. A missing link remains valid in version 1 backups. Invalid links in the form or a backup leave saved problems unchanged.
