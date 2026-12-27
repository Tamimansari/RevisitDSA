import assert from 'node:assert/strict';
import test from 'node:test';
import { load, parseBackup, save, serialize } from '../src/data.mjs';
import { addProblem, review } from '../src/schedule.mjs';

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
  save(destination, parseBackup(backup));
  assert.deepEqual(load(destination), [first, second]);
});

test('malformed JSON and an invalid second interval leave saved data intact', () => {
  const storage = memoryStorage();
  save(storage, [second]);
  const before = storage.getItem('revisitdsa.v1');
  const invalid = JSON.stringify({ version: 1, problems: [first, { ...second, intervalIndex: 5 }] });
  assert.throws(() => save(storage, parseBackup('{')), /invalid JSON/);
  assert.throws(() => save(storage, parseBackup(invalid)), /Problem 2.*interval/);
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
