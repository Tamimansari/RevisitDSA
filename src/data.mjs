import { intervals, isDate, validateLink } from './schedule.mjs';
import { difficulties, orderTechniques, relationLabels } from './graph.mjs';
import { emptyLibrary } from './seed.mjs';

// RevisitDSA v1. PatternPath only reads this key during migration.
export const storageKey = 'revisitdsa.v1';

function validatedReview(value, label) {
  const { intervalIndex, dueDate, lastReviewed } = value ?? {};
  if (!Number.isInteger(intervalIndex) || intervalIndex < 0 || intervalIndex >= intervals.length) {
    throw new Error(label + ' has an invalid review interval.');
  }
  if (!isDate(dueDate) || (lastReviewed !== null && (!isDate(lastReviewed) || lastReviewed >= dueDate))) {
    throw new Error(label + ' has an invalid date.');
  }
  return { intervalIndex, dueDate, lastReviewed };
}

function validate(document) {
  if (document?.version !== 1 || !Array.isArray(document.problems)) {
    throw new Error('Choose a RevisitDSA version 1 backup.');
  }
  const ids = new Set();
  return document.problems.map((problem, index) => {
    const { id, title } = problem ?? {};
    const row = 'Problem ' + (index + 1);
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new Error(row + ' needs a unique ID.');
    }
    ids.add(id);
    if (typeof title !== 'string' || !title.trim()) {
      throw new Error(row + ' needs a title.');
    }
    const schedule = validatedReview(problem, row);
    const link = validateLink(problem.link, row);
    return { id, title: title.trim(), ...schedule, ...(link && { link }) };
  });
}

export function parseBackup(text) {
  let document;
  try {
    document = JSON.parse(text);
  } catch {
    throw new Error('This file contains invalid JSON.');
  }
  return validate(document);
}

export function serialize(problems) {
  const document = { version: 1, problems };
  return JSON.stringify({ version: 1, problems: validate(document) });
}

export function load(storage) {
  const saved = storage.getItem(storageKey);
  return saved === null ? [] : parseBackup(saved);
}

export function save(storage, problems) {
  storage.setItem(storageKey, serialize(problems));
}

// Storage events can arrive after a user action in another tab.
export function update(storage, change, confirmChange) {
  const snapshot = storage.getItem(storageKey);
  const current = snapshot === null ? [] : parseBackup(snapshot);
  if (confirmChange) {
    if (!confirmChange(current)) return null;
    if (storage.getItem(storageKey) !== snapshot) {
      throw new Error('Saved progress changed. Check the list and try again.');
    }
  }
  const next = change(current);
  save(storage, next);
  return next;
}

export function restore(storage, incoming, confirmReplacement) {
  const snapshot = storage.getItem(storageKey);
  if (snapshot !== null) {
    let count;
    try {
      count = parseBackup(snapshot).length;
    } catch {
      count = null;
    }
    if (count !== 0 && !confirmReplacement(count, incoming.length)) return null;
    if (storage.getItem(storageKey) !== snapshot) {
      throw new Error('Saved progress changed during import. Check the list and try again.');
    }
  }
  save(storage, incoming);
  return incoming;
}

export const libraryKey = 'patternpath.v2';
export const maxBackupBytes = 16 * 1024 * 1024;

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function text(value, label) {
  requireValue(typeof value === 'string' && value.trim(), label + ' is required.');
  return value.trim();
}

function records(items, label, clean) {
  requireValue(Array.isArray(items), 'Expected a list of ' + label + ' records.');
  const ids = new Set();
  return items.map((record, i) => {
    const row = label + ' ' + (i + 1);
    const id = record?.id;
    requireValue(typeof id === 'string' && id.trim() && !ids.has(id), row + ' needs a unique ID.');
    ids.add(id);
    return clean(record, row);
  });
}

export function validateLibrary(value) {
  requireValue(value?.version === 2, 'Expected a PatternPath version 2 library.');
  const names = new Set();
  const techniques = records(value.techniques, 'Technique', (t, row) => {
    const name = text(t.name, row + ' name');
    const key = name.toLowerCase();
    requireValue(!names.has(key), 'A technique named “' + name + '” already exists.');
    names.add(key);
    const needs = t.prerequisiteIds;
    requireValue(Array.isArray(needs) && new Set(needs).size === needs.length,
      name + ' needs a list of distinct prerequisites.');
    return { id: t.id, name, prerequisiteIds: [...needs] };
  });
  orderTechniques(techniques);
  const techniqueIds = new Set(techniques.map(t => t.id));
  const problems = records(value.problems, 'Problem', (p, row) => {
    const title = text(p.title, row + ' title');
    const platform = text(p.platform, row + ' platform');
    const link = validateLink(p.link, row);
    requireValue(difficulties.includes(p.difficulty), row + ' needs a valid difficulty.');
    requireValue(['solved', 'planned'].includes(p.status), row + ' needs a valid status.');
    requireValue(Array.isArray(p.steps) && p.steps.length, row + ' needs at least one step.');
    const steps = records(p.steps, row + ', step', (step, label) => {
      const { id, techniqueId } = step;
      const legacy = techniqueId === null && p.status === 'solved' && p.steps.length === 1 && step.note === '';
      requireValue(legacy || techniqueIds.has(techniqueId), label + ' needs a known technique.');
      const note = legacy ? '' : text(step.note, label + ' note');
      requireValue(note.length <= 280, label + ' note exceeds 280 characters.');
      if (p.status === 'planned') requireValue(step.review === null, label + ' must not have a review.');
      const review = p.status === 'solved' ? validatedReview(step.review, label) : null;
      return { id, techniqueId, note, review };
    });
    return { id: p.id, title, platform, ...(link && { link }), difficulty: p.difficulty, status: p.status, steps };
  });

  requireValue(Array.isArray(value.relations), 'Expected a list of problem relations.');
  const problemIds = new Set(problems.map(p => p.id));
  const seen = new Set();
  const relations = value.relations.map(relation => {
    let { fromId, toId, type } = relation ?? {};
    requireValue(relationLabels.has(type), 'Unknown relationship type.');
    requireValue(fromId !== toId && problemIds.has(fromId) && problemIds.has(toId),
      'Choose two different existing problems.');
    if (type === 'variantOf' && fromId > toId) [fromId, toId] = [toId, fromId];
    const key = JSON.stringify([fromId, toId, type]);
    requireValue(!seen.has(key), 'These problems already have that relationship.');
    seen.add(key);
    return { fromId, toId, type };
  });
  return { version: 2, techniques, problems, relations };
}

export function migrateV1(document) {
  const library = emptyLibrary();
  library.problems = validate(document).map(({ id, title, link, ...review }) => ({
    id, title, ...(link && { link }), platform: 'Unspecified', difficulty: 'Unspecified',
    status: 'solved', steps: [{ id: 'legacy', techniqueId: null, note: '', review }]
  }));
  return library;
}

export function parseLibrary(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('This file contains invalid JSON.');
  }
  if (data?.version === 1) return migrateV1(data);
  return validateLibrary(data);
}

export function serializeLibrary(library) {
  return JSON.stringify(validateLibrary(library));
}

export function removeProblem(library, id) {
  const problems = library.problems.filter(p => p.id !== id);
  requireValue(problems.length !== library.problems.length, 'The problem no longer exists.');
  const relations = library.relations.filter(r => r.fromId !== id && r.toId !== id);
  return { ...library, problems, relations };
}

export function removeTechnique(library, id) {
  const usage = library.problems.find(p => p.steps.some(s => s.techniqueId === id));
  if (usage) throw new Error('Change the steps in “' + usage.title + '” first.');
  const child = library.techniques.find(t => t.prerequisiteIds.includes(id));
  if (child) throw new Error('Remove this prerequisite from “' + child.name + '” first.');
  return { ...library, techniques: library.techniques.filter(t => t.id !== id) };
}

// Use the exact stored bytes as a revision, including across confirmation dialogs.
export function snapshot(storage) {
  const raw = storage.getItem(libraryKey);
  return { raw, legacy: raw === null ? storage.getItem(storageKey) : null };
}

function unchanged(storage, expected) {
  const current = snapshot(storage);
  requireValue(current.raw === expected.raw && current.legacy === expected.legacy,
    'Your library changed in another tab. Reopen the editor and try again.');
}

function commit(storage, expected, candidate) {
  const library = validateLibrary(candidate);
  const raw = JSON.stringify(library);
  unchanged(storage, expected);
  storage.setItem(libraryKey, raw);
  return { library, revision: { raw, legacy: null } };
}

function libraryFrom(revision) {
  if (revision.raw !== null) return validateLibrary(JSON.parse(revision.raw));
  if (revision.legacy !== null) return migrateV1(JSON.parse(revision.legacy));
  return emptyLibrary();
}

export function openLibrary(storage) {
  const revision = snapshot(storage);
  const library = libraryFrom(revision);
  if (revision.legacy === null) return { library, revision };
  try {
    return { ...commit(storage, revision, library), migrated: true };
  } catch (error) {
    // Keep the validated v1 snapshot exportable. The next edit retries the write.
    if (error.name !== 'QuotaExceededError') throw error;
    return { library, revision };
  }
}

export function changeLibrary(storage, revision, change) {
  unchanged(storage, revision);
  const current = libraryFrom(revision);
  const next = change(current);
  return next === null ? null : commit(storage, revision, next);
}

export function restoreLibrary(storage, revision, incoming, approve) {
  const next = validateLibrary(incoming);
  unchanged(storage, revision);
  if (revision.raw !== null || revision.legacy !== null) {
    let current;
    try {
      current = parseLibrary(revision.raw ?? revision.legacy);
    } catch {
      current = null;
    }
    if (!approve(current, next)) return null;
  }
  return commit(storage, revision, next);
}
