import { intervals, isDate, validateLink } from './schedule.mjs';

export const storageKey = 'revisitdsa.v1';

function validate(document) {
  if (document?.version !== 1 || !Array.isArray(document.problems)) {
    throw new Error('Choose a RevisitDSA version 1 backup.');
  }
  const ids = new Set();
  return document.problems.map((problem, index) => {
    const { id, title, intervalIndex, dueDate, lastReviewed } = problem ?? {};
    const row = 'Problem ' + (index + 1);
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new Error(row + ' needs a unique ID.');
    }
    ids.add(id);
    if (typeof title !== 'string' || !title.trim()) {
      throw new Error(row + ' needs a title.');
    }
    if (!Number.isInteger(intervalIndex) || intervalIndex < 0 || intervalIndex >= intervals.length) {
      throw new Error(row + ' has an invalid review interval.');
    }
    if (!isDate(dueDate) || (lastReviewed !== null && (!isDate(lastReviewed) || lastReviewed >= dueDate))) {
      throw new Error(row + ' has an invalid date.');
    }
    const link = validateLink(problem.link, row);
    return { id, title: title.trim(), intervalIndex, dueDate, lastReviewed, ...(link && { link }) };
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
