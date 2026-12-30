import assert from 'node:assert/strict';
import test from 'node:test';
import { load, parseBackup, restore, save, serialize, update } from '../src/data.mjs';
import { addProblem, addSamples, deleteProblem, dueQueue, review } from '../src/schedule.mjs';

function memoryStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value))
  };
}

const first = {
  id: 'p1', title: 'Hill paths', intervalIndex: 1,
  dueDate: '2027-03-05', lastReviewed: '2027-03-02'
};
const second = {
  id: 'p2', title: 'Hidden lanterns', intervalIndex: 0,
  dueDate: '2027-03-03', lastReviewed: null
};

test('a fresh read restores the reviewed and newly added problems from storage', () => {
  const storage = memoryStorage();
  assert.deepEqual(load(storage), []);
  save(storage, addProblem([], 'p1', first.title, '2027-03-01'));
  const updated = review(load(storage), 'p1', 'easy', '2027-03-02');
  save(storage, addProblem(updated, 'p2', second.title, '2027-03-02'));
  assert.deepEqual(load(storage), [first, second]);
});

test('export and import into empty storage preserve every field of two records', () => {
  const backup = serialize([first, second]);
  assert.deepEqual(JSON.parse(backup), { version: 1, problems: [first, second] });
  const destination = memoryStorage();
  restore(destination, parseBackup(backup), () => assert.fail('Empty store requested confirmation'));
  assert.deepEqual(load(destination), [first, second]);
});

test('malformed JSON and an invalid second interval leave saved data intact', () => {
  const storage = memoryStorage();
  save(storage, [second]);
  const before = storage.getItem('revisitdsa.v1');
  const invalid = JSON.stringify({ version: 1, problems: [first, { ...second, intervalIndex: 5 }] });
  assert.throws(() => restore(storage, parseBackup('{'), () => true), /invalid JSON/);
  assert.throws(() => restore(storage, parseBackup(invalid), () => true), /Problem 2.*interval/);
  assert.equal(storage.getItem('revisitdsa.v1'), before);
  assert.deepEqual(load(storage), [second]);
});

test('import rejects unsupported versions, duplicate IDs and invalid record fields', () => {
  assert.throws(() => parseBackup('{"version":2,"problems":[]}'), /version 1/);
  assert.throws(() => parseBackup('{"version":1,"problems":{}}'), /version 1/);
  for (const change of [
    { id: first.id }, { id: ' ' }, { title: ' ' }, { intervalIndex: -1 },
    { intervalIndex: 1.5 }, { intervalIndex: '1' }, { dueDate: '2027-02-29' },
    { lastReviewed: '2027-04-31' }, { lastReviewed: undefined }
  ]) {
    const backup = JSON.stringify({ version: 1, problems: [first, { ...second, ...change }] });
    assert.throws(() => parseBackup(backup), /Problem 2/);
  }
});

test('unreadable stored JSON is preserved for recovery', () => {
  const storage = memoryStorage();
  storage.setItem('revisitdsa.v1', '{');
  assert.throws(() => load(storage), /invalid JSON/);
  assert.equal(storage.getItem('revisitdsa.v1'), '{');
});

test('a storage write failure reaches the caller and preserves the previous save', () => {
  const storage = memoryStorage();
  save(storage, [first]);
  storage.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError'); };
  assert.throws(() => save(storage, [second]), { name: 'QuotaExceededError' });
  assert.deepEqual(load(storage), [first]);
});

test('an edit reads the latest save even before the storage event arrives', () => {
  const storage = memoryStorage();
  save(storage, [first]);
  update(storage, current => addProblem(current, second.id, second.title, '2027-03-02'));
  assert.deepEqual(load(storage), [first, second]);
  assert.throws(() => update(storage, current => review(current, first.id, 'easy', '2027-03-04')), /due later/);
  assert.deepEqual(load(storage), [first, second]);
});

test('only a confirmed restore can overwrite unreadable progress', () => {
  const storage = memoryStorage();
  storage.setItem('revisitdsa.v1', '{');
  assert.throws(() => update(storage, () => [first]), /invalid JSON/);
  assert.equal(restore(storage, [first], () => false), null);
  assert.equal(storage.getItem('revisitdsa.v1'), '{');
  restore(storage, [first], () => true);
  assert.deepEqual(load(storage), [first]);
});

test('a change during replacement confirmation cancels the stale import', () => {
  const storage = memoryStorage();
  save(storage, [first]);
  assert.throws(() => restore(storage, [], () => {
    save(storage, [first, second]);
    return true;
  }), /changed/);
  assert.deepEqual(load(storage), [first, second]);
});

test('replacing a populated list with an empty backup requires approval', () => {
  const storage = memoryStorage();
  save(storage, [first, second]);
  const cancelled = restore(storage, [], (current, incoming) => {
    assert.deepEqual([current, incoming], [2, 0]);
    return false;
  });
  assert.equal(cancelled, null);
  assert.deepEqual(load(storage), [first, second]);
  restore(storage, [], () => true);
  assert.deepEqual(load(storage), []);
});

test('backups require real years and a due date after the last review', () => {
  for (const problem of [
    { ...second, dueDate: '0000-01-01' },
    { ...first, dueDate: '2027-03-01' },
    { ...first, dueDate: '2027-03-02' }
  ]) {
    assert.throws(() => parseBackup(JSON.stringify({ version: 1, problems: [problem] })), /date/);
  }
});

test('deleting a problem requires approval and preserves a same-title sibling after reload', () => {
  const storage = memoryStorage();
  const sibling = { ...first, id: 'sibling', link: 'https://example.org/path' };
  save(storage, [first, sibling, second]);
  const remove = list => deleteProblem(list, first.id);
  assert.equal(update(storage, remove, () => false), null);
  assert.deepEqual(load(storage), [first, sibling, second]);
  update(storage, remove, () => true);
  assert.deepEqual(load(storage), [sibling, second]);
  assert.throws(() => update(storage, remove), /no longer exists/);
  assert.deepEqual(load(storage), [sibling, second]);
});

test('samples span yesterday, today and tomorrow and append without changing saved work', () => {
  const storage = memoryStorage();
  let id = 0;
  const add = list => addSamples(list, '2028-03-01', () => 'sample-' + ++id);
  const samples = update(storage, add, list => !list.length);
  assert.deepEqual(samples.map(p => p.dueDate), ['2028-02-29', '2028-03-01', '2028-03-02']);
  assert.deepEqual(dueQueue(samples, '2028-03-01'), samples.slice(0, 2));
  save(storage, [first]);
  assert.equal(update(storage, add, list => !list.length), null);
  assert.deepEqual(load(storage), [first]);
  update(storage, add, () => true);
  const saved = load(storage);
  assert.deepEqual(saved[0], first);
  assert.equal(saved.length, 4);
  assert.equal(new Set(saved.map(p => p.id)).size, 4);
});

test('an intervening save during confirmation cancels a stale deletion', () => {
  const storage = memoryStorage();
  save(storage, [first]);
  assert.throws(() => update(storage, list => deleteProblem(list, first.id), () => {
    save(storage, [first, second]);
    return true;
  }), /changed/);
  assert.deepEqual(load(storage), [first, second]);
});

test('web links survive review and version 1 backup round trips alongside unlinked records', () => {
  for (const link of ['https://example.org/tasks?q=1#part', 'http://example.org:8080/solve']) {
    const added = addProblem([first], 'new', 'Map paths', '2027-03-01', ' ' + link + ' ');
    const reviewed = review(added, 'new', 'easy', '2027-03-02');
    const restored = parseBackup(serialize(reviewed));
    assert.deepEqual(restored[0], first);
    assert.equal(restored[1].link, link);
    assert.deepEqual(restored, reviewed);
  }
});

test('unsafe, relative or malformed links cannot enter storage via form logic or backups', () => {
  const storage = memoryStorage();
  save(storage, [first]);
  for (const link of [
    'javascript:alert(1)', 'data:text/html,test', 'ftp://example.org', 'file:///tmp/x',
    '//example.org', '/relative', 'https://', 'https:///missing', 'https://bad host',
    'https://example.org:99999/', 'https://reader@example.org/', '', false, null, 42,
    ['https://example.org']
  ]) {
    assert.throws(() => addProblem([], 'p', 'Paths', '2027-03-01', link), /link/);
    const problems = [first, { ...second, link }];
    assert.throws(() => save(storage, problems), /Problem 2.*link/);
    const file = JSON.stringify({ version: 1, problems });
    assert.throws(() => restore(storage, parseBackup(file), () => true), /Problem 2.*link/);
    assert.deepEqual(load(storage), [first]);
  }
});
