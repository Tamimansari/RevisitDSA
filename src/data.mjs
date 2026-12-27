import { intervals, isDate } from './schedule.mjs';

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
    if (!isDate(dueDate) || (lastReviewed !== null && !isDate(lastReviewed))) {
      throw new Error(row + ' has an invalid date.');
    }
    return { id, title: title.trim(), intervalIndex, dueDate, lastReviewed };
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
