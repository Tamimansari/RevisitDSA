export const relationLabels = new Map([
  ['easierVersionOf', ['Easier version of', 'Harder version of']],
  ['buildsOn', ['Builds on', 'Is a prerequisite problem for']],
  ['variantOf', ['Variant of', 'Variant of']]
]);

const alphabetical = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
const compareId = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const byTitle = (a, b) => alphabetical(a.title, b.title) || compareId(a.id, b.id);
const techniquesOf = problem => new Set(problem.steps.map(s => s.techniqueId).filter(id => id !== null));

function closure(byId, targets) {
  const found = new Set(targets);
  // Set iteration includes prerequisites added during this walk.
  for (const id of found) {
    const node = byId.get(id);
    if (!node) throw new Error('Unknown technique or prerequisite.');
    for (const prerequisite of node.prerequisiteIds) found.add(prerequisite);
  }
  return found;
}

// Every node left by Kahn's algorithm has at least one unresolved prerequisite.
function cycleMessage(byId, pending) {
  const seen = new Map();
  const path = [];
  let id = pending.keys().next().value;
  while (!seen.has(id)) {
    seen.set(id, path.length);
    path.push(id);
    id = byId.get(id).prerequisiteIds.find(key => pending.has(key));
  }
  const cycle = [...path.slice(seen.get(id)), id].reverse();
  return 'Prerequisite cycle: ' + cycle.map(key => byId.get(key).name).join(' → ');
}

export function orderTechniques(techniques, targets) {
  return orderFromIndex(new Map(techniques.map(t => [t.id, t])), targets);
}

function orderFromIndex(byId, targets) {
  const ids = closure(byId, targets ?? byId.keys());
  const children = new Map(Array.from(ids, id => [id, []]));
  const pending = new Map();
  const ready = [];
  const compare = (a, b) => alphabetical(byId.get(a).name, byId.get(b).name) || compareId(a, b);
  for (const id of ids) {
    const needs = byId.get(id).prerequisiteIds;
    pending.set(id, needs.length);
    if (!needs.length) ready.push(id);
    for (const parent of needs) children.get(parent).push(id);
  }
  // Keep the smallest ready name at the end for constant-time removal.
  ready.sort((a, b) => compare(b, a));
  const result = [];
  while (ready.length) {
    const id = ready.pop();
    pending.delete(id);
    result.push(byId.get(id));
    for (const child of children.get(id)) {
      const count = pending.get(child) - 1;
      pending.set(child, count);
      if (!count) {
        let lo = 0, hi = ready.length;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (compare(ready[mid], child) > 0) lo = mid + 1;
          else hi = mid;
        }
        ready.splice(lo, 0, child);
      }
    }
  }
  if (pending.size) throw new Error(cycleMessage(byId, pending));
  return result;
}

export function buildIndex(library) {
  const techniques = new Map(library.techniques.map(t => [t.id, t]));
  const problems = new Map(library.problems.map(p => [p.id, p]));
  const uses = new Map();
  const known = new Set();
  for (const problem of library.problems) {
    problem.steps.forEach((step, position) => {
      const id = step.techniqueId;
      if (id === null) return;
      if (!uses.has(id)) uses.set(id, new Map());
      const group = uses.get(id);
      if (!group.has(problem.id)) group.set(problem.id, []);
      group.get(problem.id).push({ number: position + 1, note: step.note });
      if (problem.status === 'solved') known.add(id);
    });
  }
  return { techniques, problems, uses, known };
}

export function searchProblems(index, query) {
  const term = query.trim().toLowerCase();
  const matches = text => text.toLowerCase().includes(term);
  const results = [];
  for (const problem of index.problems.values()) {
    let match = '';
    if (term) {
      if (matches(problem.title)) match = 'Title';
      else {
        for (const [i, step] of problem.steps.entries()) {
          const name = index.techniques.get(step.techniqueId)?.name;
          if (name && matches(name)) match = 'Step ' + (i + 1) + ' · ' + name;
          else if (matches(step.note)) match = 'Note ' + (i + 1) + ' · ' + step.note;
          if (match) break;
        }
      }
      if (!match) continue;
    }
    results.push({ problem, match });
  }
  return results;
}

export function relatedProblems(library, index, problem) {
  const results = new Map();
  function neighbor(id) {
    if (!results.has(id)) results.set(id, { problem: index.problems.get(id), manual: [], shared: [] });
    return results.get(id);
  }
  for (const relation of library.relations) {
    const { fromId, toId, type } = relation;
    if (fromId !== problem.id && toId !== problem.id) continue;
    const forward = fromId === problem.id;
    const label = relationLabels.get(type)[forward ? 0 : 1];
    neighbor(forward ? toId : fromId).manual.push({ relation, label });
  }
  for (const id of techniquesOf(problem)) {
    const group = index.uses.get(id);
    for (const [other, steps] of group) {
      if (other === problem.id) continue;
      neighbor(other).shared.push({
        technique: index.techniques.get(id), here: group.get(problem.id), there: steps
      });
    }
  }
  return [...results.values()].sort((a, b) => Number(!!b.manual.length) - Number(!!a.manual.length)
    || b.shared.length - a.shared.length || byTitle(a.problem, b.problem));
}

export function learningPath(library, index, problem) {
  return orderTechniques(library.techniques, techniquesOf(problem)).map(technique => {
    const practice = [];
    for (const [id, steps] of index.uses.get(technique.id) ?? []) {
      const solved = index.problems.get(id);
      if (solved.status === 'solved') practice.push({ problem: solved, steps });
    }
    return { technique, practice, gap: practice.length === 0 };
  });
}

export const difficulties = ['Easy', 'Medium', 'Hard', 'Unspecified'];

export function suggestions(index) {
  const results = [];
  const gaps = new Map();
  for (const problem of index.problems.values()) {
    if (problem.status !== 'planned') continue;
    const ids = techniquesOf(problem);
    const fresh = [...ids].filter(id => !index.known.has(id));
    if (fresh.length !== 1) continue;
    const [id] = fresh;
    if (!gaps.has(id)) {
      const path = orderFromIndex(index.techniques, [id]);
      gaps.set(id, path.filter(t => t.id !== id && !index.known.has(t.id)));
    }
    results.push({ problem, technique: index.techniques.get(id), missing: gaps.get(id), reused: ids.size - 1 });
  }
  return results.sort((a, b) => a.missing.length - b.missing.length || b.reused - a.reused
    || difficulties.indexOf(a.problem.difficulty) - difficulties.indexOf(b.problem.difficulty)
    || byTitle(a.problem, b.problem));
}
