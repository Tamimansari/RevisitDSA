export const byId = id => document.getElementById(id);

// A dialog can close and reopen for a different record while another tab holds the lock.
export async function withEditorSave(dialog, request) {
  if (!dialog) return request();
  const submit = dialog.querySelector('button.primary');
  if (submit.disabled) return null;
  submit.disabled = true;
  dialog.querySelector('.error').textContent = '';
  const controller = new AbortController();
  const cancel = () => controller.abort();
  dialog.addEventListener('close', cancel);
  try {
    return await request(controller.signal);
  } catch (error) {
    if (controller.signal.aborted) return null;
    throw error;
  } finally {
    dialog.removeEventListener('close', cancel);
    submit.disabled = false;
  }
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function group(className, ...children) {
  const node = element('div', className);
  node.append(...children);
  return node;
}

export function button(text, action, className = '', label) {
  const node = element('button', className, text);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  node.addEventListener('click', action);
  return node;
}

export function makeId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
}

export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

export function displayDate(value) {
  return new Date(value + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
}
