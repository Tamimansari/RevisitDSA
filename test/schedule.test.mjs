import assert from 'node:assert/strict';
import test from 'node:test';
import { addProblem, dueQueue, review } from '../src/schedule.mjs';

test('a solve on March 1 schedules the trimmed title for March 2', () => {
  const previous = Object.freeze([]);
  const problems = addProblem(previous, 'p1', '  Missing lantern  ', '2027-03-01');
  assert.deepEqual(problems, [{
    id: 'p1',
    title: 'Missing lantern',
    intervalIndex: 0,
    dueDate: '2027-03-02',
    lastReviewed: null
  }]);
});

test('invalid titles and duplicate IDs leave existing problems intact', () => {
  const problems = Object.freeze(addProblem([], 'p1', 'Hill paths', '2027-03-01'));
  for (const title of ['', '  \t  ']) {
    assert.throws(() => addProblem(problems, 'p2', title, '2027-03-01'), /title/);
  }
  assert.throws(() => addProblem(problems, 'p1', 'Twin paths', '2027-03-01'), /unique ID/);
});

test('the queue includes today and overdue dates, oldest first with stable ties', () => {
  const problems = Object.freeze([
    { id: 'future', dueDate: '2027-03-06' },
    { id: 'today', dueDate: '2027-03-05' },
    { id: 'older', dueDate: '2027-03-04' },
    { id: 'also-older', dueDate: '2027-03-04' }
  ]);
  const idsOn = date => dueQueue(problems, date).map(problem => problem.id);
  assert.deepEqual(idsOn('2027-03-03'), []);
  assert.deepEqual(idsOn('2027-03-05'), ['older', 'also-older', 'today']);
  assert.deepEqual(idsOn('2027-03-06'), ['older', 'also-older', 'today', 'future']);
});

const overdue = Object.freeze({
  id: 'p1',
  title: 'River forks',
  intervalIndex: 1,
  dueDate: '2027-03-04',
  lastReviewed: '2027-03-01'
});

test('an overdue review counts from March 10 and changes only the selected ID', () => {
  const other = { ...overdue, id: 'p2' };
  const problems = Object.freeze([other, overdue]);
  const reviewed = { ...overdue, lastReviewed: '2027-03-10' };
  assert.deepEqual(review(problems, 'p1', 'easy', '2027-03-10'), [
    other, { ...reviewed, intervalIndex: 2, dueDate: '2027-03-17' }
  ]);
  assert.deepEqual(review(problems, 'p1', 'hard', '2027-03-10'), [
    other, { ...reviewed, intervalIndex: 0, dueDate: '2027-03-11' }
  ]);
});

test('Easy advances through 3, 7, 14 and 30 days and stays at 30', () => {
  let problems = addProblem([], 'p1', 'River forks', '2027-02-28');
  for (const [date, index, due] of [
    ['2027-03-01', 1, '2027-03-04'],
    ['2027-03-04', 2, '2027-03-11'],
    ['2027-03-11', 3, '2027-03-25'],
    ['2027-03-25', 4, '2027-04-24'],
    ['2027-04-24', 4, '2027-05-24']
  ]) {
    problems = review(problems, 'p1', 'easy', date);
    assert.equal(problems[0].intervalIndex, index);
    assert.equal(problems[0].dueDate, due);
    assert.deepEqual(dueQueue(problems, date), []);
  }
});

test('Hard resets every interval to one day, including over New Year', () => {
  for (let intervalIndex = 0; intervalIndex <= 4; intervalIndex++) {
    const [result] = review([{ ...overdue, intervalIndex }], 'p1', 'hard', '2027-12-31');
    assert.equal(result.intervalIndex, 0);
    assert.equal(result.dueDate, '2028-01-01');
  }
});

test('calendar dates survive leap day and the US autumn clock change', () => {
  assert.equal(addProblem([], 'p1', 'Leaf count', '2028-02-28')[0].dueDate, '2028-02-29');
  assert.equal(review([overdue], 'p1', 'hard', '2027-11-07')[0].dueDate, '2027-11-08');
});

test('future, missing and unsupported reviews are rejected', () => {
  assert.throws(() => review([overdue], 'p1', 'easy', '2027-03-03'), /due later/);
  assert.throws(() => review([overdue], 'p2', 'easy', '2027-03-04'), /no longer exists/);
  assert.throws(() => review([overdue], 'p1', 'skip', '2027-03-04'), /Hard or Easy/);
});

test('invalid calendar inputs cannot silently hide or misdate problems', () => {
  assert.throws(() => dueQueue([overdue], '2027-02-29'), /date/);
  assert.throws(() => addProblem([], 'p1', 'Orbit', '0000-03-01'), /date/);
  assert.throws(() => review([overdue], 'p1', 'easy', '9999-12-31'), /date/);
});
