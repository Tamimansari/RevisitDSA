import { addProblem, dueQueue, intervals, review } from './schedule.mjs';
import { load, parseBackup, restore, serialize, storageKey, update } from './data.mjs';
import { drawArtwork } from './art.mjs';

const byId = id => document.getElementById(id);
const form = byId('solve');
const title = byId('title');
const file = byId('file');
const list = byId('list');
const status = byId('status');
let problems = [];
let showAll = false;
let needsRecovery = false;
let midnightTimer;

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

function displayDate(value) {
  return new Date(value + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
}

function announce(message, error = false) {
  status.classList.toggle('error', error);
  status.textContent = message;
}

function rowFor(problem, date) {
  const row = document.createElement('li');
  const info = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = problem.title;
  const detail = document.createElement('p');
  detail.className = 'detail';
  const due = problem.dueDate === date ? 'Due today' : 'Due ' + displayDate(problem.dueDate);
  detail.textContent = due + ' · ' + intervals[problem.intervalIndex] + '-day interval';
  info.append(name, detail);
  row.append(info);

  if (problem.dueDate <= date) {
    const actions = document.createElement('div');
    actions.className = 'ratings';
    for (const rating of ['hard', 'easy']) {
      const button = document.createElement('button');
      button.className = rating;
      const nextIndex = Math.min(problem.intervalIndex + 1, intervals.length - 1);
      button.textContent = rating === 'hard' ? 'Hard · 1d' : 'Easy · ' + intervals[nextIndex] + 'd';
      button.setAttribute('aria-label', problem.title + ', ' + button.textContent);
      button.addEventListener('click', () => {
        const rate = current => review(current, problem.id, rating, today());
        persist(() => update(localStorage, rate), problem.id);
      });
      actions.append(button);
    }
    row.append(actions);
  }
  return row;
}

function render() {
  const date = today();
  const queue = dueQueue(problems, date);
  const visible = showAll ? problems : queue;
  byId('today').dateTime = date;
  byId('today').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
  });
  byId('due').textContent = byId('queue-count').textContent = queue.length;
  byId('total').textContent = byId('all-count').textContent = problems.length;
  byId('upcoming').textContent = problems.length - queue.length;
  byId('queue').setAttribute('aria-pressed', String(!showAll));
  byId('all').setAttribute('aria-pressed', String(showAll));
  byId('empty').hidden = visible.length > 0 || needsRecovery;
  if (visible.length === 0) {
    byId('empty-heading').textContent = problems.length ? 'All caught up!' : 'No problems yet';
    const next = problems.map(problem => problem.dueDate).sort()[0];
    byId('hint').textContent = next
      ? 'Your next review is due ' + displayDate(next) + '.'
      : 'Add a solved problem to schedule your first review for tomorrow.';
  }
  const rows = document.createDocumentFragment();
  for (const problem of visible) rows.append(rowFor(problem, date));
  list.replaceChildren(rows);
  title.disabled = byId('add').disabled = byId('export').disabled = needsRecovery;
}

function reload() {
  try {
    problems = load(localStorage);
    needsRecovery = false;
    announce('');
  } catch {
    problems = [];
    needsRecovery = true;
    announce('Could not read saved progress. Check browser storage or import a backup to recover.', true);
  }
  render();
}

async function persist(write, id) {
  let next;
  try {
    // Serialize the read and write together when multiple tabs share this origin.
    next = navigator.locks ? await navigator.locks.request(storageKey, write) : write();
  } catch (error) {
    reload();
    if (needsRecovery) return false;
    announce(error instanceof DOMException ? 'Could not save progress. Check browser storage.' : error.message, true);
    return false;
  }
  if (next === null) return false;
  problems = next;
  needsRecovery = false;
  if (id) {
    const problem = problems.find(item => item.id === id);
    announce('Next review for “' + problem.title + '” is ' + displayDate(problem.dueDate) + '.');
  } else {
    showAll = true;
    announce('Backup restored. Problems saved in this browser: ' + problems.length + '.');
  }
  render();
  return true;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (byId('add').disabled) return;
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const value = title.value;
  byId('add').disabled = true;
  const add = current => addProblem(current, id, value, today());
  const saved = await persist(() => update(localStorage, add), id);
  byId('add').disabled = needsRecovery;
  if (saved && title.value === value) form.reset();
  if (!needsRecovery) title.focus();
});

for (const filter of ['queue', 'all']) {
  byId(filter).addEventListener('click', () => {
    showAll = filter === 'all';
    render();
  });
}

byId('export').addEventListener('click', () => {
  reload();
  if (needsRecovery) return;
  const blob = new Blob([serialize(problems)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'revisitdsa-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

byId('import').addEventListener('click', () => file.click());

function confirmReplacement(count, incomingCount) {
  const current = count === null ? 'unreadable stored data' : count + ' saved problems';
  return confirm('Replace ' + current + ' with ' + incomingCount + ' problems from this backup?');
}

file.addEventListener('change', async () => {
  const selected = file.files[0];
  if (!selected) return;
  file.value = '';
  byId('import').disabled = true;
  try {
    if (selected.size > 16 * 1024 * 1024) throw new Error('Choose a backup of 16 MiB or less.');
    const incoming = parseBackup(await selected.text());
    await persist(() => restore(localStorage, incoming, confirmReplacement));
  } catch (error) {
    announce('Import failed. ' + error.message, true);
  } finally {
    byId('import').disabled = false;
  }
});

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) reload();
});

function refreshCalendar() {
  if (byId('today').dateTime !== today()) reload();
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  clearTimeout(midnightTimer);
  midnightTimer = setTimeout(refreshCalendar, midnight - now);
}

window.addEventListener('focus', refreshCalendar);
window.addEventListener('pageshow', event => {
  if (event.persisted) reload();
  refreshCalendar();
});
drawArtwork();
refreshCalendar();
