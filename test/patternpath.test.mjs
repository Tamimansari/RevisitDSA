import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIndex, learningPath, orderTechniques, relatedProblems, searchProblems, suggestions
} from '../src/graph.mjs';
import { removeProblem, removeTechnique, validateLibrary } from '../src/data.mjs';
import { rateStep, scheduleProblem, stepQueue } from '../src/schedule.mjs';
import { emptyLibrary, withExamples } from '../src/seed.mjs';

const day = '2024-02-28';
const ids = results => results.map(row => row.problem.id);
function problem(id, techniques, title = id, difficulty = 'Easy') {
  return {
    id, title, platform: 'Practice', difficulty, status: 'planned',
    steps: techniques.map((techniqueId, i) => ({
      id: 's' + i, techniqueId, note: 'Visit layer ' + i, review: null
    }))
  };
}
const solve = (p, date = day) => scheduleProblem({ ...p, status: 'solved' }, p, date);
const library = (...problems) => ({ ...emptyLibrary(), problems });
const technique = (id, ...prerequisiteIds) => ({ id, name: id, prerequisiteIds });

test('a diamond emits shared ancestors once, orders newly ready nodes and omits other branches', () => {
  const graph = [
    technique('Target', 'Zulu', 'Alpha'), technique('Zulu', 'Base'),
    technique('Alpha', 'Bridge'), technique('Bridge', 'Base'), technique('Base'), technique('Other')
  ];
  for (const nodes of [graph, [...graph].reverse()]) {
    const path = orderTechniques(nodes, ['Target', 'Target', 'Bridge']);
    assert.deepEqual(path.map(t => t.id), ['Base', 'Bridge', 'Alpha', 'Zulu', 'Target']);
  }
});

test('cycle diagnostics name the actual loop, excluding blocked dependents', () => {
  const graph = [technique('Tail', 'A'), technique('A', 'B'), technique('B', 'A'), technique('Root')];
  assert.deepEqual(orderTechniques(graph, ['Root']), [technique('Root')]);
  assert.throws(() => orderTechniques(graph), /^Error: Prerequisite cycle: A → B → A$/);
  assert.throws(() => orderTechniques([technique('A', 'A')]), /A → A/);
  assert.throws(() => orderTechniques([technique('A', 'Gone')]), /Unknown/);
});

test('mixed-case literal search returns each problem once and identifies the matching field', () => {
  const a = problem('a', ['binary', 'bfs', 'bfs'], 'Copper Arch');
  a.steps[1].note = 'Visit [north].*';
  const index = buildIndex(library(a, problem('b', ['grid'])));
  for (const [query, match] of [
    ['  pER aR ', 'Title'], ['BfS', 'Step 2 · BFS'], ['[NORTH].*', 'Note 2 · Visit [north].*']
  ]) {
    assert.deepEqual(searchProblems(index, query), [{ problem: a, match }]);
  }
  assert.deepEqual(ids(searchProblems(index, '  ')), ['a', 'b']);
  assert.deepEqual(searchProblems(index, '.*$'), []);
});

test('related results group repeated notes on both sides and recalculate after edits', () => {
  const a = problem('a', ['bfs', 'binary', 'bfs']);
  const b = problem('b', ['grid', 'bfs', 'bfs']);
  const c = problem('c', ['binary', 'bfs']);
  const lib = library(a, b, c, problem('d', ['answer']));
  lib.relations.push({ fromId: 'd', toId: 'a', type: 'buildsOn' });
  const related = () => relatedProblems(lib, buildIndex(lib), a);
  assert.deepEqual(ids(related()), ['d', 'c', 'b']);
  const [shared] = related()[2].shared;
  assert.deepEqual(shared.here, [{ number: 1, note: 'Visit layer 0' }, { number: 3, note: 'Visit layer 2' }]);
  assert.deepEqual(shared.there, [{ number: 2, note: 'Visit layer 1' }, { number: 3, note: 'Visit layer 2' }]);
  b.steps = b.steps.slice(0, 1);
  assert.deepEqual(ids(related()), ['d', 'c']);
});

test('directed links have inverse labels and variants are symmetric even with shared steps', () => {
  const a = problem('a', ['bfs']), b = problem('b', ['bfs']);
  const lib = library(a, b);
  lib.relations = ['easierVersionOf', 'buildsOn', 'variantOf'].map(type => ({ fromId: 'b', toId: 'a', type }));
  const clean = validateLibrary(lib);
  assert.deepEqual(clean.relations[2], { fromId: 'a', toId: 'b', type: 'variantOf' });
  const labels = p => {
    const rows = relatedProblems(clean, buildIndex(clean), p);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].shared.length, 1);
    return rows[0].manual.map(m => m.label);
  };
  assert.deepEqual(labels(b), ['Easier version of', 'Builds on', 'Variant of']);
  assert.deepEqual(labels(a), ['Harder version of', 'Is a prerequisite problem for', 'Variant of']);
  lib.relations.push(clean.relations[2]);
  assert.throws(() => validateLibrary(lib), /already have/);
});

test('worked example distinguishes solution order, practice gaps and one new technique', () => {
  let n = 0;
  const lib = withExamples(emptyLibrary(), () => String(++n));
  const [lantern, harbor, dial, fog] = lib.problems;
  const next = () => suggestions(buildIndex(lib)).map(r => [r.problem.title, r.technique.id]);
  const path = () => learningPath(lib, buildIndex(lib), fog);
  assert.deepEqual(next(), [['Lantern Rings', 'bfs'], ['Signal Dial', 'binary']]);
  lib.problems[0] = solve(lantern);
  assert.deepEqual(next(), [[harbor.title, 'grid'], [dial.title, 'binary']]);
  assert.deepEqual(path().map(r => r.technique.id), ['bfs', 'binary', 'feasible', 'answer']);
  assert.deepEqual(path().map(r => r.gap), [false, true, true, true]);
  assert.deepEqual(path()[0].practice, [{
    problem: lib.problems[0], steps: [{ number: 1, note: 'Visit lamps one layer at a time.' }]
  }]);
  lib.problems[2] = solve(dial);
  assert.deepEqual(path().map(r => r.gap), [false, false, true, true]);
  assert.deepEqual(fog.steps.map(s => s.techniqueId), ['answer', 'feasible', 'bfs']);
});

test('suggestions count distinct techniques, then rank by gaps, reuse, difficulty, title and ID', () => {
  const lib = library(
    solve(problem('known', ['bfs'])), problem('zero', ['bfs']), problem('two', ['binary', 'grid']),
    problem('blocked', ['answer', 'bfs']), problem('hard', ['grid'], 'A', 'Hard'),
    problem('z', ['grid'], 'Z'), problem('b', ['grid'], 'A'), problem('a', ['grid'], 'A'),
    problem('reuse', ['bfs', 'grid', 'bfs', 'grid'], 'Z', 'Hard')
  );
  const rows = suggestions(buildIndex(lib));
  assert.deepEqual(ids(rows), ['reuse', 'a', 'b', 'z', 'hard', 'blocked']);
  assert.equal(rows[0].reused, 1);
  assert.deepEqual(rows.at(-1).missing.map(t => t.id), ['binary', 'feasible']);
  assert.deepEqual(suggestions(buildIndex(library(...lib.problems.slice(0, 3)))), []);
});

test('blocked targets list gaps in learning order without inferring knowledge from a solved child', () => {
  const lib = library(solve(problem('done', ['grid'])), problem('two', ['end']), problem('one', ['mid']));
  lib.techniques.push(technique('mid', 'bfs'), technique('end', 'mid'));
  const rows = suggestions(buildIndex(lib));
  assert.deepEqual(rows.map(r => r.missing.map(t => t.id)), [['bfs'], ['bfs', 'mid']]);
});

test('a renamed seed cannot also substitute for a missing technique in the sample pack', () => {
  for (const [removed, renamed] of [['grid', 'binary'], ['answer', 'bfs']]) {
    const original = emptyLibrary();
    const name = original.techniques.find(t => t.id === removed).name;
    const lib = removeTechnique(original, removed);
    lib.techniques.find(t => t.id === renamed).name = name;
    let n = 0;
    assert.throws(() => withExamples(lib, () => String(++n)), /before loading examples/);
    assert.equal(n, 0);
    assert.deepEqual(lib.problems, []);
  }
});

test('sample append uses fresh IDs, respects edits and never silently restores a removed seed', () => {
  let n = 0;
  const add = lib => withExamples(lib, () => String(++n));
  const lib = emptyLibrary();
  lib.techniques.find(t => t.id === 'grid').id = 'custom';
  lib.techniques[0].name = 'Breadth first';
  const once = add(lib);
  const twice = validateLibrary(add(once));
  assert.equal(twice.problems.length, 8);
  assert.deepEqual(twice.problems.slice(0, 4), once.problems);
  assert.equal(twice.problems[1].steps[1].techniqueId, 'custom');
  assert.equal(buildIndex(twice).known.size, 0);
  assert.throws(() => removeTechnique(once, 'custom'), /Harbor Tiles/);
  assert.throws(() => removeTechnique(lib, 'bfs'), /prerequisite/);
  assert.throws(() => add(removeTechnique(lib, 'custom')), /Shortest path/);
});

test('deleting by ID removes only incident links, even with identical titles', () => {
  const lib = library(...['a', 'b', 'c'].map(id => problem(id, ['bfs'], 'Stone Loop')));
  lib.relations = [['a', 'b'], ['b', 'c'], ['a', 'c']].map(([fromId, toId]) => ({ fromId, toId, type: 'buildsOn' }));
  const after = removeProblem(lib, 'b');
  assert.deepEqual(after.problems, [lib.problems[0], lib.problems[2]]);
  assert.deepEqual(after.relations, [lib.relations[2]]);
  assert.throws(() => removeProblem(after, 'b'), /no longer exists/);
});

test('first solve, reorder, note edit and technique replacement preserve independent schedules', () => {
  const p = solve(problem('a', ['bfs', 'bfs']));
  assert.deepEqual(p.steps.map(s => s.review.dueDate), ['2024-02-29', '2024-02-29']);
  const rated = rateStep(library(p), 'a', 's1', 'easy', '2024-03-01').problems[0];
  const [first, second] = rated.steps;
  assert.deepEqual(first, p.steps[0]);
  assert.deepEqual(second.review, { intervalIndex: 1, lastReviewed: '2024-03-01', dueDate: '2024-03-04' });
  const edited = scheduleProblem({ ...rated, steps: [
    { ...second, note: 'Return by layer' }, first, { ...first, id: 'new' }
  ] }, rated, '2024-03-02');
  assert.deepEqual(edited.steps.map(s => [s.id, s.review.dueDate]), [
    ['s1', '2024-03-04'], ['s0', '2024-02-29'], ['new', '2024-03-03']
  ]);
  const changed = scheduleProblem({ ...edited, steps: [{ ...second, techniqueId: 'grid' }, first] }, edited, '2024-03-02');
  assert.deepEqual(changed.steps[0].review, { intervalIndex: 0, lastReviewed: null, dueDate: '2024-03-03' });
  assert.deepEqual(changed.steps[1], first);
});

test('the queue orders by due date, title, ID and position and skips future and planned steps', () => {
  const rows = [solve(problem('b', ['bfs'], 'Echo')), solve(problem('a', ['bfs', 'grid'], 'Echo')),
    solve(problem('c', ['bfs'], 'Arc')), solve(problem('d', ['bfs'], 'Zoo'), '2024-02-01'),
    solve(problem('e', ['bfs']), '2024-02-29'), problem('f', ['bfs'])];
  assert.deepEqual(stepQueue(rows, '2024-02-29').map(r => r.problem.id + r.position), ['d0', 'c0', 'a0', 'a1', 'b0']);
});

test('Easy advances and caps at 30 calendar days, overdue Hard resets from the rating date', () => {
  let lib = library(solve(problem('p', ['bfs'])));
  for (const [date, index, due] of [
    ['2024-03-09', 1, '2024-03-12'], ['2024-03-12', 2, '2024-03-19'],
    ['2024-03-19', 3, '2024-04-02'], ['2024-04-02', 4, '2024-05-02'],
    ['2024-11-02', 4, '2024-12-02'], ['2024-12-31', 0, '2025-01-01']
  ]) {
    lib = rateStep(lib, 'p', 's0', index ? 'easy' : 'hard', date);
    assert.deepEqual(lib.problems[0].steps[0].review, { intervalIndex: index, lastReviewed: date, dueDate: due });
  }
});

test('reject ratings for missing, unsolved, future or already rated steps and unknown ratings', () => {
  const lib = library(solve(problem('a', ['bfs'])), problem('b', ['bfs']));
  for (const [id, step] of [['a', 'gone'], ['gone', 's0'], ['b', 's0']]) {
    assert.throws(() => rateStep(lib, id, step, 'easy', day), /not scheduled/);
  }
  assert.throws(() => rateStep(lib, 'a', 's0', 'easy', day), /later/);
  assert.throws(() => rateStep(lib, 'a', 's0', 'pass', '2024-02-29'), /Hard or Easy/);
  const updated = rateStep(lib, 'a', 's0', 'hard', '2024-02-29');
  assert.throws(() => rateStep(updated, 'a', 's0', 'easy', '2024-02-29'), /later/);
});
