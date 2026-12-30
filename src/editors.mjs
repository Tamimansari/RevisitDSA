import { difficulties } from './graph.mjs';
import { scheduleProblem } from './schedule.mjs';
import { byId, button, element, group, makeId, today } from './ui.mjs';

function upsert(items, record) {
  const i = items.findIndex(item => item.id === record.id);
  return i === -1 ? [...items, record] : items.map(item => item.id === record.id ? record : item);
}

export function createEditors(getState, save) {
  const editor = byId('problem-editor');
  const techniqueEditor = byId('technique-editor');
  const steps = byId('steps');
  let editing, revision;
  let technique, graphRevision;

  for (const dialog of [editor, techniqueEditor]) {
    for (const control of dialog.querySelectorAll('.close, .cancel')) {
      control.onclick = () => dialog.close();
    }
  }

  function populate(select, value) {
    const choices = getState().library.techniques.map(t => new Option(t.name, t.id));
    select.replaceChildren(new Option('Choose a technique', ''), ...choices);
    select.value = value ?? '';
  }

  function numberSteps() {
    [...steps.children].forEach((row, i) => {
      row.querySelector('strong').textContent = 'Step ' + (i + 1);
      row.querySelector('select').setAttribute('aria-label', 'Step ' + (i + 1) + ' technique');
      row.querySelector('textarea').setAttribute('aria-label', 'Step ' + (i + 1) + ' note');
      row.querySelector('.up').disabled = i === 0;
      row.querySelector('.down').disabled = i === steps.childElementCount - 1;
      row.querySelector('.delete').disabled = steps.childElementCount === 1;
    });
  }

  function appendStep(step) {
    const row = element('div', 'draft-step');
    row.dataset.id = step?.id ?? makeId();
    const select = element('select');
    select.required = true;
    populate(select, step?.techniqueId);
    const note = element('textarea');
    note.required = true;
    note.maxLength = 280;
    note.rows = 2;
    note.placeholder = 'What does this technique do here?';
    note.value = step?.note ?? '';
    function move(up) {
      if (up) steps.insertBefore(row, row.previousElementSibling);
      else steps.insertBefore(row.nextElementSibling, row);
      numberSteps();
      select.focus();
    }
    const remove = button('Remove', () => {
      if (step?.review && !confirm('Remove this step and its review history when you save?')) return;
      row.remove();
      numberSteps();
      byId('add-step').focus();
    }, 'delete');
    const actions = group('tools',
      button('↑', () => move(true), 'up', 'Move step up'),
      button('↓', () => move(false), 'down', 'Move step down'), remove);
    row.append(group('row', element('strong'), actions), select, note);
    steps.append(row);
    numberSteps();
    return select;
  }

  function editProblem(problem = null) {
    editing = problem;
    revision = getState().revision;
    editor.querySelector('.error').textContent = '';
    byId('problem-heading').textContent = problem ? 'Edit problem' : 'Add problem';
    byId('title').value = problem?.title ?? '';
    byId('link').value = problem?.link ?? '';
    byId('platform').value = problem?.platform ?? '';
    byId('progress').value = problem?.status ?? 'planned';
    const options = difficulties.filter(d => d !== 'Unspecified' || problem?.difficulty === d);
    byId('difficulty').replaceChildren(...options.map(d => new Option(d, d)));
    byId('difficulty').value = problem?.difficulty ?? 'Easy';
    steps.replaceChildren();
    if (problem) problem.steps.forEach(appendStep);
    else appendStep();
    editor.showModal();
    editor.scrollTop = 0;
    byId('title').focus();
  }

  byId('add-step').onclick = () => appendStep().focus();
  byId('problem-form').onsubmit = event => {
    event.preventDefault();
    const previous = editing;
    const draft = {
      id: previous?.id ?? makeId(),
      title: byId('title').value,
      link: byId('link').value.trim() || undefined,
      platform: byId('platform').value,
      difficulty: byId('difficulty').value,
      status: byId('progress').value,
      steps: [...steps.children].map(row => ({
        id: row.dataset.id,
        techniqueId: row.querySelector('select').value,
        note: row.querySelector('textarea').value
      }))
    };
    save(current => {
      const problem = scheduleProblem(draft, previous, today());
      if (previous?.status === 'solved') {
        const reset = draft.status === 'planned' || previous.steps.some(old =>
          old.techniqueId !== null && draft.steps.some(s => s.id === old.id && s.techniqueId !== old.techniqueId));
        if (reset && !confirm('This edit resets review history for the affected steps. Save changes?')) return null;
      }
      return { ...current, problems: upsert(current.problems, problem) };
    }, {
      revision, dialog: editor, message: 'Problem saved.', openProblem: draft.id,
      done: () => editor.close()
    });
  };

  function editTechnique(item = null) {
    technique = item;
    graphRevision = editor.open ? revision : getState().revision;
    techniqueEditor.querySelector('.error').textContent = '';
    byId('technique-heading').textContent = item ? 'Edit technique' : 'Add technique';
    byId('technique-name').value = item?.name ?? '';
    const checklist = byId('prerequisites');
    checklist.replaceChildren();
    for (const option of getState().library.techniques) {
      if (item?.id === option.id) continue;
      const input = element('input');
      input.type = 'checkbox';
      input.value = option.id;
      input.checked = item?.prerequisiteIds.includes(option.id) ?? false;
      const label = element('label');
      label.append(input, option.name);
      checklist.append(label);
    }
    techniqueEditor.showModal();
    techniqueEditor.scrollTop = 0;
    byId('technique-name').focus();
  }

  byId('new-technique').onclick = () => editTechnique();
  byId('technique-form').onsubmit = event => {
    event.preventDefault();
    const item = {
      id: technique?.id ?? makeId(),
      name: byId('technique-name').value,
      prerequisiteIds: [...byId('prerequisites').querySelectorAll(':checked')].map(input => input.value)
    };
    save(current => ({ ...current, techniques: upsert(current.techniques, item) }), {
      revision: graphRevision, dialog: techniqueEditor, message: 'Technique saved.',
      done() {
        techniqueEditor.close();
        if (!editor.open) return;
        revision = getState().revision;
        for (const select of steps.querySelectorAll('select')) populate(select, select.value);
        const unassigned = steps.querySelector('select:invalid');
        if (unassigned) unassigned.value = item.id;
      }
    });
  };

  return { editProblem, editTechnique };
}
