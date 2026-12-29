import { drawArtwork } from './art.mjs';
import {
  libraryKey, storageKey, maxBackupBytes, snapshot, openLibrary, changeLibrary,
  parseLibrary, restoreLibrary, serializeLibrary
} from './data.mjs';
import { buildIndex } from './graph.mjs';
import { stepQueue } from './schedule.mjs';
import { withExamples } from './seed.mjs';
import { createEditors } from './editors.mjs';
import { showView } from './views.mjs';
import { byId, makeId, today } from './ui.mjs';

const state = { view: 'library', selected: null, section: 'steps', library: null };
const editors = createEditors(() => state, save);
const search = byId('search');
const filter = byId('filter');
let timer;

function announce(message = '', error = false) {
  byId('status').classList.toggle('error', error);
  byId('status').textContent = message;
}

function navigate(view, selected = null, section = 'steps') {
  state.view = view;
  state.selected = selected;
  state.section = section;
  announce();
  render();
  byId('views').scrollIntoView({ block: 'nearest' });
  byId('content').querySelector('h2')?.focus({ preventScroll: true });
}

function openProblem(id, section) {
  navigate('library', id, section);
}

function resetSearch() {
  search.value = '';
  filter.value = '';
}

function loadExamples() {
  save(current => {
    if (current.problems.length && !confirm('Add four planned examples alongside your saved problems?')) return null;
    return withExamples(current, makeId);
  }, {
    message: 'Four examples added. Open one and mark it solved after practicing.',
    done: resetSearch
  });
}

function render() {
  const date = today();
  byId('today').dateTime = date;
  byId('today').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
  });
  byId('workspace').hidden = !state.library;
  byId('export').disabled = !state.library;
  if (!state.library) {
    for (const key of ['due', 'solved', 'known']) byId(key).textContent = '–';
    return;
  }
  if (!state.index.problems.has(state.selected)) state.selected = null;
  const queue = stepQueue(state.library.problems, date);
  byId('due').textContent = byId('due-count').textContent = queue.length;
  byId('known').textContent = state.index.known.size;
  byId('solved').textContent = state.library.problems.filter(p => p.status === 'solved').length;
  byId('total').textContent = state.library.problems.length;
  for (const tab of byId('views').children) tab.setAttribute('aria-pressed', String(tab.id === state.view));
  const inLibrary = state.view === 'library' && !state.selected;
  byId('toolbar').hidden = !inLibrary;
  byId('sample-tools').hidden = !inLibrary || !state.library.problems.length;
  showView(state, queue, date, { save, navigate, openProblem, loadExamples, resetSearch, ...editors });
}

function accept(result) {
  state.library = result.library;
  state.revision = result.revision;
  state.index = buildIndex(result.library);
}

function locked(operation) {
  return navigator.locks ? navigator.locks.request(libraryKey, operation) : operation();
}

async function reload() {
  try {
    const result = await locked(() => openLibrary(localStorage));
    accept(result);
    announce(result.migrated ? 'RevisitDSA progress imported. Classify each old solve to add it to learning paths.' : '');
  } catch {
    state.library = null;
    announce('Could not open saved progress. Check browser storage or import a backup to recover. Your data was kept.', true);
  }
  render();
}

async function save(change, options) {
  const { revision = state.revision, dialog, message, done, openProblem: selected } = options;
  const submit = dialog?.querySelector('button.primary');
  if (submit) {
    if (submit.disabled) return;
    submit.disabled = true;
    dialog.querySelector('.error').textContent = '';
  }
  try {
    const result = await locked(() => changeLibrary(localStorage, revision, change));
    if (!result) return;
    accept(result);
    if (selected) {
      state.view = 'library';
      state.selected = selected;
      state.section = 'steps';
      resetSearch();
    }
    done?.();
    render();
    announce(message);
  } catch (error) {
    const text = error instanceof DOMException ? 'Could not save. Check browser storage.' : error.message;
    if (dialog?.open) dialog.querySelector('.error').textContent = text;
    else announce(text, true);
  } finally {
    if (submit) submit.disabled = false;
  }
}

function summary(library) {
  if (!library) return 'unreadable saved data';
  return library.problems.length + ' problems, ' + library.techniques.length + ' techniques and '
    + library.relations.length + ' manual links';
}

byId('export').onclick = async () => {
  try {
    const latest = await locked(() => openLibrary(localStorage));
    accept(latest);
    render();
    const blob = new Blob([serializeLibrary(latest.library)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'patternpath-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    announce('Unable to export the current library. Check browser storage.', true);
  }
};

const file = byId('file');
byId('import').onclick = () => file.click();
file.onchange = async () => {
  const selected = file.files[0];
  file.value = '';
  if (!selected) return;
  byId('import').disabled = true;
  try {
    if (selected.size > maxBackupBytes) throw new Error('Choose a backup of 16 MiB or less.');
    const revision = snapshot(localStorage);
    const incoming = parseLibrary(await selected.text());
    const approve = (previous, next) => confirm('Replace ' + summary(previous) + ' with '
      + summary(next) + ' from the backup? This replaces the entire library and prerequisite graph.');
    const result = await locked(() => restoreLibrary(localStorage, revision, incoming, approve));
    if (!result) return;
    accept(result);
    resetSearch();
    navigate('library');
    announce('Backup restored. Saved ' + summary(state.library) + '.');
  } catch (error) {
    announce('Import failed. ' + error.message, true);
  } finally {
    byId('import').disabled = false;
  }
};

for (const tab of byId('views').children) tab.onclick = () => navigate(tab.id);
byId('samples').onclick = loadExamples;
byId('add').onclick = () => editors.editProblem();
search.oninput = render;
filter.onchange = render;
window.addEventListener('storage', event => {
  if (event.key === libraryKey || event.key === null || (event.key === storageKey && !state.revision?.raw)) reload();
});

function refreshCalendar() {
  if (byId('today').dateTime !== today()) render();
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  clearTimeout(timer);
  timer = setTimeout(refreshCalendar, midnight - now);
}

window.addEventListener('focus', refreshCalendar);
window.addEventListener('pageshow', event => {
  if (event.persisted) reload();
  refreshCalendar();
});
drawArtwork();
refreshCalendar();
reload();
