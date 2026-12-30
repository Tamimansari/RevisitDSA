import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changeLibrary, libraryKey, maxBackupBytes, openLibrary, parseLibrary, removeTechnique,
  restoreLibrary, serializeLibrary, snapshot, storageKey, validateLibrary
} from '../src/data.mjs';
import { buildIndex, learningPath } from '../src/graph.mjs';
import { rateStep, scheduleProblem, stepQueue } from '../src/schedule.mjs';
import { emptyLibrary, withExamples } from '../src/seed.mjs';
import { withEditorSave } from '../src/ui.mjs';

const old = {
  version: 1,
  problems: [
    { id: 'one', title: 'Amber Wheel', link: 'https://example.org/amber',
      intervalIndex: 3, dueDate: '2024-03-02', lastReviewed: '2024-02-17' },
    { id: 'two', title: 'Frost Kite', intervalIndex: 0, dueDate: '2024-03-07', lastReviewed: null }
  ]
};
const raw = JSON.stringify(old);
function memory(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    writes: 0,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); this.writes++; }
  };
}

function populated() {
  let n = 0;
  const lib = withExamples(emptyLibrary(), () => 'id-' + ++n);
  const [first, second] = lib.problems;
  lib.problems[1] = scheduleProblem({ ...second, status: 'solved' }, second, '2024-03-01');
  lib.relations.push({ type: 'buildsOn', fromId: second.id, toId: first.id });
  return lib;
}

test('v1 file and storage migration preserve both schedules and optional links without guessing skills', () => {
  const store = memory({ 'revisitdsa.v1': raw });
  const { library, migrated } = openLibrary(store);
  assert.equal(migrated, true);
  assert.deepEqual(library, parseLibrary(raw));
  assert.deepEqual(library.techniques, emptyLibrary().techniques);
  assert.deepEqual(library.relations, []);
  assert.equal(library.problems.length, 2);
  old.problems.forEach(({ id, title, link, ...review }, i) => {
    const p = library.problems[i];
    assert.deepEqual(p, {
      id, title, ...(link && { link }), status: 'solved', platform: 'Unspecified', difficulty: 'Unspecified',
      steps: [{ id: 'legacy', techniqueId: null, note: '', review }]
    });
    assert.deepEqual(learningPath(library, buildIndex(library), p), []);
  });
  assert.equal(buildIndex(library).known.size, 0);
  assert.deepEqual(stepQueue(library.problems, '2024-03-05').map(r => r.problem.id), ['one']);
  const rated = rateStep(library, 'one', 'legacy', 'hard', '2024-03-05');
  assert.equal(rated.problems[0].steps[0].review.dueDate, '2024-03-06');
  assert.deepEqual(rated.problems[1], library.problems[1]);
  assert.equal(store.getItem(storageKey), raw);
  assert.deepEqual(JSON.parse(store.getItem('patternpath.v2')), library);
  assert.equal(store.writes, 1);
});

test('first classification preserves the legacy schedule across two reloads without new writes', () => {
  const store = memory({ [storageKey]: raw });
  const { revision, library } = openLibrary(store);
  const p = library.problems[0];
  const step = { ...p.steps[0], techniqueId: 'binary', note: 'Halve the wheel' };
  const edited = scheduleProblem({ ...p, steps: [step] }, p, '2024-04-01');
  changeLibrary(store, revision, current => ({ ...current, problems: [edited, current.problems[1]] }));
  for (let i = 0; i < 2; i++) {
    const again = openLibrary(store);
    assert.equal(again.migrated, undefined);
    assert.deepEqual(again.library.problems, [{ ...p, steps: [step] }, library.problems[1]]);
    assert.deepEqual([...buildIndex(again.library).known], ['binary']);
  }
  assert.equal(store.writes, 2);
  assert.equal(store.getItem(storageKey), raw);
});

test('empty v1 imports stay empty and v2 with deleted defaults takes precedence over v1', () => {
  const empty = JSON.stringify({ version: 1, problems: [] });
  assert.deepEqual(parseLibrary(empty), emptyLibrary());
  assert.deepEqual(openLibrary(memory({ [storageKey]: empty })).library, emptyLibrary());
  const custom = removeTechnique(emptyLibrary(), 'grid');
  const store = memory({ [storageKey]: raw, [libraryKey]: serializeLibrary(custom) });
  assert.deepEqual(openLibrary(store).library, custom);
  assert.equal(store.writes, 0);
});

test('corrupt v2 never falls back to stale v1 and needs explicit approval for recovery', () => {
  const store = memory({ [storageKey]: raw, [libraryKey]: '{' });
  assert.throws(() => openLibrary(store));
  const revision = snapshot(store);
  const result = restoreLibrary(store, revision, emptyLibrary(), current => {
    assert.equal(current, null);
    return false;
  });
  assert.equal(result, null);
  assert.equal(store.getItem(libraryKey), '{');
  assert.equal(store.writes, 0);
  restoreLibrary(store, revision, emptyLibrary(), () => true);
  assert.deepEqual(openLibrary(store).library, emptyLibrary());
  assert.equal(store.getItem(storageKey), raw);
});

test('a bad second v1 row blocks the entire file and startup migration', () => {
  for (const invalid of [
    { id: 'one' }, { title: ' ' }, { intervalIndex: 5 }, { dueDate: '2023-02-29' },
    { lastReviewed: '2024-03-07' }, { link: 'javascript:void(0)' }
  ]) {
    const bad = JSON.stringify({ version: 1, problems: [old.problems[0], { ...old.problems[1], ...invalid }] });
    const store = memory({ [storageKey]: bad });
    assert.throws(() => parseLibrary(bad), /Problem 2/);
    assert.throws(() => openLibrary(store), /Problem 2/);
    assert.equal(store.writes, 0);
    assert.equal(store.getItem(storageKey), bad);
  }
});

test('a v2 file round trip retains graph edits, literal text, step order, ratings and links', () => {
  const lib = populated();
  lib.techniques[0].name = 'Flood layers';
  lib.techniques[0].prerequisiteIds = ['binary'];
  const p = lib.problems[1];
  p.link = 'http://example.org/tiles';
  p.title = '<b>Tiles</b>';
  p.steps.reverse();
  p.steps[0].note = '<em>Trace a layer</em>';
  const rated = rateStep(lib, p.id, p.steps[1].id, 'easy', '2024-03-03');
  const file = serializeLibrary(rated);
  const store = memory();
  restoreLibrary(store, snapshot(store), parseLibrary(file), () => assert.fail('Empty storage'));
  assert.deepEqual(openLibrary(store).library, rated);
  assert.equal(store.writes, 1);
  assert.equal(maxBackupBytes, 16 * 1024 * 1024);
});

test('trim declared text, allow 280 characters and discard undeclared fields', () => {
  const lib = populated();
  lib.problems[0].statement = 'Excluded';
  lib.problems[0].title = '  Glass Lake ';
  lib.problems[0].steps[0].note = 'x'.repeat(280);
  const clean = validateLibrary(lib);
  assert.equal(clean.problems[0].title, 'Glass Lake');
  assert.equal(clean.problems[0].steps[0].note.length, 280);
  assert.ok(!('statement' in clean.problems[0]));
});

test('invalid step, graph, link and relation records fail before confirmation or storage writes', () => {
  const store = memory({ [libraryKey]: serializeLibrary(populated()) });
  const revision = snapshot(store);
  const cases = [
    [p => { p.title = ' '; }, /title/], [p => { p.platform = ''; }, /platform/],
    [p => { p.status = 'new'; }, /status/], [p => { p.difficulty = '?'; }, /difficulty/],
    [p => { p.steps = []; }, /at least one/],
    [p => { p.steps[0].techniqueId = 'gone'; }, /known technique/],
    [p => { p.steps[0].note = ' '; }, /note/], [p => { p.steps[0].note = 'x'.repeat(281); }, /280/],
    [p => { p.steps.push(p.steps[0]); }, /unique ID/],
    [p => { p.steps[0].review = {}; }, /must not have/],
    [p => { p.link = 'javascript:void(0)'; }, /HTTP/],
    [p => { p.link = 'https://guest@example.org'; }, /sign-in/],
    [(p, l) => { l.problems.push(p); }, /unique ID/],
    [(p, l) => { l.problems[1].steps[1].review.lastReviewed = '2024-03-02'; }, /date/],
    [(p, l) => { l.problems[1].steps[1].review.intervalIndex = 1.5; }, /interval/],
    [(p, l) => { l.techniques[1].name = ' bFs '; }, /already exists/],
    [(p, l) => { l.techniques.push(l.techniques[0]); }, /unique ID/],
    [(p, l) => { l.techniques[0].prerequisiteIds = ['gone']; }, /Unknown/],
    [(p, l) => { l.techniques[0].prerequisiteIds = ['bfs']; }, /cycle/],
    [(p, l) => { l.techniques[1].prerequisiteIds = ['bfs', 'bfs']; }, /distinct/],
    [(p, l) => { l.relations[0].type = 'near'; }, /relationship type/],
    [(p, l) => { l.relations[0].toId = 'gone'; }, /different existing/],
    [(p, l) => { l.relations[0].fromId = p.id; }, /different existing/]
  ];
  for (const [change, reason] of cases) {
    const lib = populated();
    change(lib.problems[0], lib);
    assert.throws(() => parseLibrary(JSON.stringify(lib)), reason);
    assert.throws(() => restoreLibrary(store, revision, lib, () => assert.fail()), reason);
  }
  for (const bad of ['{', 'null', '{"version":"1","problems":[]}', '{"version":3}']) {
    assert.throws(() => parseLibrary(bad));
  }
  assert.equal(store.writes, 0);
  assert.deepEqual(snapshot(store), revision);
});

test('a disconnected cycle blocks graph edits and imports atomically', () => {
  const store = memory({ [libraryKey]: serializeLibrary(populated()) });
  const revision = snapshot(store);
  const cyclic = populated();
  cyclic.techniques.push({ id: 'a', name: 'Lift', prerequisiteIds: ['b'] },
    { id: 'b', name: 'Tilt', prerequisiteIds: ['a'] });
  assert.throws(() => changeLibrary(store, revision, () => cyclic), /Lift → Tilt → Lift/);
  assert.throws(() => parseLibrary(JSON.stringify(cyclic)), /Lift → Tilt → Lift/);
  assert.deepEqual(snapshot(store), revision);
  assert.equal(store.writes, 0);
});

test('cancelled edits and v1 replacement of a customized graph leave storage intact', () => {
  const graph = removeTechnique(emptyLibrary(), 'answer');
  const store = memory({ [libraryKey]: serializeLibrary(graph) });
  const revision = snapshot(store);
  assert.equal(changeLibrary(store, revision, () => null), null);
  assert.equal(restoreLibrary(store, revision, parseLibrary(raw), (current, next) => {
    assert.deepEqual(current, graph);
    assert.equal(next.problems.length, 2);
    return false;
  }), null);
  assert.equal(store.writes, 0);
  assert.deepEqual(snapshot(store), revision);
});

test('a second tab changing data before an edit or during approval wins', () => {
  const store = memory({ [libraryKey]: serializeLibrary(emptyLibrary()) });
  const revision = snapshot(store);
  const other = serializeLibrary(populated());
  assert.throws(() => restoreLibrary(store, revision, parseLibrary(raw), () => {
    store.setItem(libraryKey, other);
    return true;
  }), /another tab/);
  assert.throws(() => changeLibrary(store, revision, () => emptyLibrary()), /another tab/);
  assert.equal(store.writes, 1);
  assert.equal(store.getItem(libraryKey), other);
});

test('closing an editor aborts its queued lock request before the next edit', async () => {
  const dialog = new EventTarget();
  const submit = { disabled: false };
  const error = { textContent: 'Previous error' };
  dialog.querySelector = selector => selector === '.error' ? error : submit;
  let pending;
  const queued = withEditorSave(dialog, signal => new Promise((resolve, reject) => {
    pending = signal;
    signal.addEventListener('abort', () => reject(signal.reason));
  }));
  assert.equal(submit.disabled, true);
  assert.equal(error.textContent, '');
  assert.equal(await withEditorSave(dialog, () => assert.fail('Duplicate submission')), null);
  dialog.dispatchEvent(new Event('close'));
  assert.equal(pending.aborted, true);
  assert.equal(await queued, null);
  assert.equal(submit.disabled, false);
  assert.equal(await withEditorSave(dialog, signal => !signal.aborted), true);
  await assert.rejects(withEditorSave(dialog, () => { throw new Error('Write failed'); }), /Write failed/);
  assert.equal(submit.disabled, false);
});

test('a full store keeps v1 available for export and the next edit retries migration', () => {
  const store = memory({ [storageKey]: raw });
  const write = store.setItem;
  store.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  const pending = openLibrary(store);
  assert.equal(pending.revision.legacy, raw);
  assert.deepEqual(parseLibrary(serializeLibrary(pending.library)), parseLibrary(raw));
  assert.equal(store.getItem(libraryKey), null);
  assert.throws(() => changeLibrary(store, pending.revision, lib => removeTechnique(lib, 'grid')), /Full/);
  store.setItem = write;
  const result = changeLibrary(store, pending.revision, lib => removeTechnique(lib, 'grid'));
  assert.equal(result.revision.legacy, null);
  assert.deepEqual(openLibrary(store).library, removeTechnique(parseLibrary(raw), 'grid'));
  assert.equal(store.getItem(storageKey), raw);
  assert.equal(store.writes, 1);
});

test('other storage errors still surface and failed restores do not replace either version', () => {
  for (const initial of [{ [storageKey]: raw }, { [libraryKey]: serializeLibrary(populated()) }]) {
    const store = memory(initial);
    store.setItem = () => { throw new Error('Storage unavailable'); };
    const before = snapshot(store);
    if (before.legacy) assert.throws(() => openLibrary(store), /Storage unavailable/);
    assert.throws(() => restoreLibrary(store, before, emptyLibrary(), () => true), /Storage unavailable/);
    assert.deepEqual(snapshot(store), before);
  }
});
