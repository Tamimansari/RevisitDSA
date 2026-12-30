export const intervals = Object.freeze([1, 3, 7, 14, 30]);

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return date.getUTCFullYear() > 0 && date.toISOString().slice(0, 10) === value;
}

function afterDays(today, days) {
  if (!isDate(today)) throw new Error('Invalid review date.');
  // Use UTC only for arithmetic on an already-local calendar date.
  const date = new Date(today + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  if (date.getUTCFullYear() > 9999) throw new Error('Review date exceeds the supported range.');
  return date.toISOString().slice(0, 10);
}

export function validateLink(value, label = 'Problem') {
  if (value === undefined) return undefined;
  const link = typeof value === 'string' ? value.trim() : '';
  const invalid = label + ' link must be an HTTP or HTTPS URL.';
  if (!/^https?:\/\/[^/?#]/i.test(link) || /[\s\\\x00-\x1f]/.test(link)) {
    throw new Error(invalid);
  }
  let url;
  try {
    url = new URL(link);
  } catch {
    throw new Error(invalid);
  }
  if (url.username || url.password) {
    throw new Error(label + ' link must not contain sign-in details.');
  }
  return link;
}

export function addProblem(problems, id, title, today, link) {
  if (typeof title !== 'string' || !title.trim()) {
    throw new Error('Enter a problem title.');
  }
  if (typeof id !== 'string' || !id.trim() || problems.some(problem => problem.id === id)) {
    throw new Error('Each problem needs a unique ID.');
  }
  return [...problems, {
    id,
    title: title.trim(),
    ...(link === undefined ? {} : { link: validateLink(link) }),
    intervalIndex: 0,
    dueDate: afterDays(today, intervals[0]),
    lastReviewed: null
  }];
}

export function deleteProblem(problems, id) {
  const remaining = problems.filter(problem => problem.id !== id);
  if (remaining.length === problems.length) throw new Error('This problem no longer exists.');
  return remaining;
}

export function addSamples(problems, today, makeId) {
  const titles = ['Lantern trail', 'Echoing staircases', 'Orchard paths'];
  return titles.reduce((list, title, i) =>
    addProblem(list, makeId(), title, afterDays(today, i - 2)), problems);
}

export function dueQueue(problems, today) {
  if (!isDate(today)) throw new Error('Invalid queue date.');
  return problems
    .filter(problem => problem.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function review(problems, id, rating, today) {
  const current = problems.find(problem => problem.id === id);
  if (!current) throw new Error('This problem no longer exists.');
  const updated = { ...current, ...nextReview(current, rating, today) };
  return problems.map(problem => problem.id === id ? updated : problem);
}

function nextReview(current, rating, today) {
  if (!isDate(today)) throw new Error('Invalid review date.');
  if (current.dueDate > today) throw new Error('This problem is due later.');
  if (rating !== 'hard' && rating !== 'easy') throw new Error('Choose Hard or Easy.');

  const intervalIndex = rating === 'hard' ? 0 : Math.min(current.intervalIndex + 1, intervals.length - 1);
  return {
    intervalIndex,
    dueDate: afterDays(today, intervals[intervalIndex]),
    lastReviewed: today
  };
}

// Step identity follows the learner's work, even when steps change position.
export function scheduleProblem(draft, previous, today) {
  const prior = new Map(previous?.steps.map(step => [step.id, step]));
  const steps = draft.steps.map(step => {
    const old = prior.get(step.id);
    const keep = old?.review && (old.techniqueId === null || old.techniqueId === step.techniqueId);
    const initial = () => ({ intervalIndex: 0, dueDate: afterDays(today, 1), lastReviewed: null });
    const schedule = draft.status === 'planned' ? null : keep ? old.review : initial();
    return { ...step, review: schedule };
  });
  return { ...draft, steps };
}

export function stepQueue(problems, today) {
  if (!isDate(today)) throw new Error('Invalid queue date.');
  const queue = [];
  for (const problem of problems) {
    if (problem.status !== 'solved') continue;
    problem.steps.forEach((step, position) => {
      if (step.review.dueDate <= today) queue.push({ problem, step, position });
    });
  }
  return queue.sort((a, b) => a.step.review.dueDate.localeCompare(b.step.review.dueDate)
    || a.problem.title.localeCompare(b.problem.title, 'en')
    || a.problem.id.localeCompare(b.problem.id, 'en') || a.position - b.position);
}

export function rateStep(library, problemId, stepId, rating, today) {
  const problem = library.problems.find(item => item.id === problemId);
  const step = problem?.steps.find(item => item.id === stepId);
  if (!step?.review || problem.status !== 'solved') throw new Error('This step is not scheduled.');
  const schedule = nextReview(step.review, rating, today);
  const steps = problem.steps.map(item => item === step ? { ...item, review: schedule } : item);
  const problems = library.problems.map(item => item === problem ? { ...item, steps } : item);
  return { ...library, problems };
}
