let backdrop;
const fallbackStack = [];

export function isDialogOpen(dialog) {
  return dialog.hasAttribute('open');
}

export function showDialog(dialog) {
  if (isDialogOpen(dialog)) return;
  if (!/MicroMessenger/i.test(navigator.userAgent) && typeof dialog.showModal === 'function') {
    try {
      dialog.showModal();
      return;
    } catch { /* Embedded browsers can expose showModal without a working top layer. */ }
  }
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'dialog-fallback-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.append(backdrop);
  }
  fallbackStack.push(dialog);
  backdrop.hidden = false;
  dialog.classList.add('dialog-fallback');
  dialog.setAttribute('open', '');
  dialog.style.zIndex = String(20 + fallbackStack.length);
  dialog.querySelector('button')?.focus({ preventScroll: true });
}

export function closeDialog(dialog) {
  if (!isDialogOpen(dialog)) return;
  if (typeof dialog.close === 'function' && !dialog.classList.contains('dialog-fallback')) {
    dialog.close();
    return;
  }
  dialog.removeAttribute('open');
  fallbackStack.splice(fallbackStack.indexOf(dialog), 1);
  backdrop.hidden = fallbackStack.length === 0;
  dialog.dispatchEvent(new Event('close'));
}
