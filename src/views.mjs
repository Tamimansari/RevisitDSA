import { removeProblem, removeTechnique } from './data.mjs';
import {
  learningPath, relatedProblems, relationLabels, searchProblems, suggestions
} from './graph.mjs';
import { intervals, rateStep, scheduleProblem } from './schedule.mjs';
import { byId, button, displayDate, element, group, today } from './ui.mjs';

const content = byId('content');
const detail = text => element('p', 'detail', text);
const badge = (text, style = '') => element('span', 'badge ' + style, text);
const heading = text => {
  const node = element('h2', '', text);
  node.tabIndex = -1;
  return node;
};

function empty(title, hint, action, handler) {
  byId('empty').hidden = false;
  byId('empty-heading').textContent = title;
  byId('hint').textContent = hint;
  const control = byId('empty-action');
  control.textContent = action;
  control.onclick = handler;
}

function showMatches(matches) {
  return matches.map(m => 'Step ' + m.number + ' · ' + m.note).join(' / ');
}

function metadata(problem) {
  const count = problem.steps.length;
  const info = group('tags', badge(problem.status === 'solved' ? 'Solved' : 'Planned', problem.status),
    element('span', '', problem.platform), element('span', '', problem.difficulty),
    element('span', '', count + (count === 1 ? ' step' : ' steps')));
  if (problem.link) {
    const link = element('a', '', 'Open problem ↗');
    link.href = problem.link;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', 'Open ' + problem.title + ' in a new tab');
    info.append(link);
  }
  return info;
}

export function showView(state, queue, date, actions) {
  const { library, index, selected, section } = state;
  const { save, navigate, openProblem, editProblem, editTechnique } = actions;
  const techniqueName = id => index.techniques.get(id)?.name ?? 'Needs classification';
  const problemLink = p => button(p.title, () => openProblem(p.id), 'text-link');
  const pathButton = p => button('Learning path →', () => openProblem(p.id, 'path'), 'quiet');
  const libraryHome = () => { actions.resetSearch(); navigate('library'); };
  content.replaceChildren();
  byId('empty').hidden = true;

  function libraryView() {
    if (!library.problems.length) {
      empty('Start your practice library', 'Add a problem or try four examples. Mark one solved to unlock its step reviews.',
        'Load sample problems', actions.loadExamples);
      return;
    }
    const status = byId('filter').value;
    const results = searchProblems(index, byId('search').value)
      .filter(({ problem }) => !status || problem.status === status);
    if (!results.length) {
      empty('No matching problems', 'Try another title, technique or note.', 'Clear filters', libraryHome);
      return;
    }
    for (const { problem, match } of results) {
      const steps = group('step-line');
      problem.steps.forEach((step, i) => {
        if (i) steps.append(element('span', 'arrow', '→'));
        steps.append(badge(techniqueName(step.techniqueId), step.techniqueId === null ? 'gap' : ''));
      });
      const body = group('body', problemLink(problem), metadata(problem), steps);
      if (match) body.append(detail('Match · ' + match));
      const control = problem.steps[0].techniqueId === null
        ? button('Classify steps', () => editProblem(problem)) : pathButton(problem);
      content.append(group('item row', body, control));
    }
  }

  function stepView(problem, step, position, includeProblem = false) {
    const body = group('body');
    if (includeProblem) body.append(problemLink(problem));
    const name = element('h3', '', techniqueName(step.techniqueId));
    body.append(group('step-title', element('span', 'number', String(position + 1)), name));
    if (step.note) body.append(element('p', 'note', step.note));
    else body.append(button('Assign a technique and add a note', () => editProblem(problem), 'quiet'));
    const block = group('item row', body);
    const review = step.review;
    if (!review) return block;
    const due = review.dueDate === date ? 'Due today' : 'Due ' + displayDate(review.dueDate);
    body.append(detail(due + ' · ' + intervals[review.intervalIndex] + '-day interval'));
    if (review.dueDate <= date) {
      const ratings = group('tools');
      for (const rating of ['hard', 'easy']) {
        const days = rating === 'hard' ? 1 : intervals[Math.min(review.intervalIndex + 1, intervals.length - 1)];
        const label = (rating === 'hard' ? 'Hard' : 'Easy') + ' · ' + days + 'd';
        const rate = () => save(current => rateStep(current, problem.id, step.id, rating, today()), {
          message: problem.title + ' · Step ' + (position + 1) + ' scheduled in ' + days + (days === 1 ? ' day.' : ' days.')
        });
        ratings.append(button(label, rate, rating, problem.title + ', step ' + (position + 1) + ', ' + label));
      }
      block.append(ratings);
    }
    return block;
  }

  function pathView(problem) {
    const path = learningPath(library, index, problem);
    if (!path.length) {
      empty('Needs classification', 'Assign a technique to map the prerequisites for this solve.',
        'Classify steps', () => editProblem(problem));
      return;
    }
    content.append(group('intro', detail('Learn these techniques in order. A gap means you have no solved steps for that technique.')));
    path.forEach(({ technique, practice, gap }, i) => {
      const block = group('item path-node', group('step-title', element('span', 'number', String(i + 1)),
        element('h3', '', technique.name), gap ? badge('Practice gap', 'gap') : badge('Practiced', 'solved')));
      if (technique.prerequisiteIds.length) {
        block.append(detail('Requires · ' + technique.prerequisiteIds.map(techniqueName).join(', ')));
      }
      for (const entry of practice) {
        block.append(group('example', problemLink(entry.problem), detail(showMatches(entry.steps))));
      }
      content.append(block);
    });
  }

  function relatedView(problem) {
    const others = library.problems.filter(p => p.id !== problem.id);
    if (!others.length) {
      empty('No other problems yet', 'Add a second problem to compare techniques or connect them manually.',
        'Add problem', () => editProblem());
      return;
    }
    const type = element('select');
    type.setAttribute('aria-label', 'Relationship from this problem');
    for (const [key, labels] of relationLabels) type.add(new Option(labels[0], key));
    const target = element('select');
    target.setAttribute('aria-label', 'Related problem');
    for (const p of others) target.add(new Option(p.title + ' · ' + p.platform, p.id));
    const connect = button('Link problems', () => {
      const relation = { fromId: problem.id, type: type.value, toId: target.value };
      save(current => ({ ...current, relations: [...current.relations, relation] }), { message: 'Problems linked.' });
    });
    content.append(group('intro', detail('Choose how this problem relates to another. Shared techniques appear automatically.'),
      group('connections', type, target, connect)));
    const related = relatedProblems(library, index, problem);
    if (!related.length) content.append(group('item', detail('No links or shared techniques yet.')));
    for (const { problem: other, manual, shared } of related) {
      const block = group('item', problemLink(other), metadata(other));
      for (const { relation, label } of manual) {
        const unlink = () => save(current => ({
          ...current,
          relations: current.relations.filter(r => r.type !== relation.type
            || r.fromId !== relation.fromId || r.toId !== relation.toId)
        }), { message: 'Manual link removed.' });
        block.append(group('relation', badge(label), button('Unlink', unlink, 'quiet', 'Remove link to ' + other.title)));
      }
      for (const pair of shared) {
        block.append(group('example', element('strong', '', pair.technique.name),
          detail('Here · ' + showMatches(pair.here)), detail(other.title + ' · ' + showMatches(pair.there))));
      }
      content.append(block);
    }
  }

  function problemView(problem) {
    const remove = button('Delete', () => save(current => {
      if (!confirm('Delete “' + problem.title + '” and its reviews and links?')) return null;
      return removeProblem(current, problem.id);
    }, { message: 'Problem deleted.' }), 'delete');
    const controls = group('tools', button('Edit', () => editProblem(problem)), remove);
    if (problem.status === 'planned') {
      controls.prepend(button('Mark solved', () => save(current => ({
        ...current,
        problems: current.problems.map(p => p.id === problem.id
          ? scheduleProblem({ ...p, status: 'solved' }, p, today()) : p)
      }), { message: 'Solved. Your first step reviews are due tomorrow.' }), 'primary'));
    }
    const tabs = group('tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Problem views');
    for (const [key, text] of [['steps', 'Solution steps'], ['path', 'Learning path'], ['related', 'Related']]) {
      const tab = button(text, () => openProblem(problem.id, key));
      tab.setAttribute('aria-pressed', String(section === key));
      tabs.append(tab);
    }
    content.append(group('intro', button('← Library', () => navigate('library'), 'quiet'),
      group('row', group('body', heading(problem.title), metadata(problem)), controls)), tabs);
    if (section === 'path') pathView(problem);
    else if (section === 'related') relatedView(problem);
    else problem.steps.forEach((step, i) => content.append(stepView(problem, step, i)));
  }

  function reviewView() {
    if (!queue.length) {
      const upcoming = library.problems.flatMap(p => p.steps.map(s => s.review?.dueDate)).filter(Boolean).sort();
      empty('No steps due', upcoming.length ? 'Your next review is due ' + displayDate(upcoming[0]) + '.'
        : 'Mark a problem solved to start reviewing its steps tomorrow.', 'Open library', libraryHome);
      return;
    }
    content.append(group('intro', heading('Steps due for review'), detail('Recall each step, then rate it to schedule the next review.')));
    for (const { problem, step, position } of queue) content.append(stepView(problem, step, position, true));
  }

  function nextView() {
    const picks = suggestions(index);
    if (!picks.length) {
      empty('No one-technique matches', 'Add a planned problem with exactly one technique you haven’t practiced in a solved problem.',
        'Open library', libraryHome);
      return;
    }
    content.append(group('intro', heading('What next'), detail('Each planned problem adds one new technique. Ready problems appear first.')));
    for (const { problem, technique, missing, reused } of picks) {
      const body = group('body', problemLink(problem), metadata(problem),
        group('tags', badge(missing.length ? 'Blocked' : 'Ready', missing.length ? 'gap' : 'solved'),
          element('strong', '', 'New · ' + technique.name)));
      body.append(detail(missing.length ? 'Practice first · ' + missing.map(t => t.name).join(', ')
        : 'Reuses ' + reused + ' practiced ' + (reused === 1 ? 'technique' : 'techniques')));
      content.append(group('item row', body, pathButton(problem)));
    }
  }

  function techniquesView() {
    content.append(group('intro row', group('body', heading('Techniques'),
      detail('Set prerequisites here to change learning paths across your library.')),
      button('+ Add technique', () => editTechnique(), 'primary')));
    for (const t of library.techniques) {
      const needs = t.prerequisiteIds.map(techniqueName);
      const remove = () => save(current => {
        const next = removeTechnique(current, t.id);
        return confirm('Delete the technique “' + t.name + '”?') ? next : null;
      }, { message: 'Technique deleted.' });
      content.append(group('item row', group('body', group('step-title', element('h3', '', t.name),
        index.known.has(t.id) ? badge('Practiced', 'solved') : badge('Not practiced')),
        detail(needs.length ? 'Requires · ' + needs.join(', ') : 'No prerequisites')),
        group('tools', button('Edit', () => editTechnique(t), '', 'Edit ' + t.name),
          button('Delete', remove, 'delete', 'Delete ' + t.name))));
    }
  }

  if (selected) problemView(index.problems.get(selected));
  else if (state.view === 'reviews') reviewView();
  else if (state.view === 'next') nextView();
  else if (state.view === 'techniques') techniquesView();
  else libraryView();
}
