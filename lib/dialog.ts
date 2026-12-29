'use client';

interface Question {
  title: string;
  text: string;
  /** What the main button does. Without it the dialog only has an OK button. */
  confirm?: string;
}

function button(label: string, value: string, className: string) {
  const el = document.createElement('button');
  el.className = className;
  el.value = value;
  el.textContent = label;
  return el;
}

/**
 * Asks before something that can't be undone, or tells what went wrong. Resolves to true
 * if the user agrees. A native dialog, so focus, Escape and screen readers just work.
 */
export function ask({ title, text, confirm }: Question): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'ask';
    const heading = document.createElement('h2');
    heading.id = 'ask-title';
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = text;
    const form = document.createElement('form');
    form.method = 'dialog';
    if (confirm) form.append(button('Cancel', '', 'btn btn--quiet'), button(confirm, 'yes', 'btn btn--destructive'));
    else form.append(button('OK', '', 'btn'));

    dialog.setAttribute('aria-labelledby', heading.id);
    dialog.append(heading, body, form);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(''); });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
