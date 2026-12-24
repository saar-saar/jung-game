type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Builds an element. Strings always become text, never markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') el.style.cssText = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.flat().filter((c): c is Node | string => c !== null && c !== undefined && c !== false));
  return el;
}

let current: HTMLDialogElement | null = null;
export const sheetOpen = () => current !== null;

/** Opens a panel over the world. Escape, the close button and a click outside all close it. */
export function openSheet(label: string, className: string, build: (close: () => void) => Child[], onClose?: () => void) {
  current?.close();
  const dialog = h('dialog', { class: `sheet ${className}`, 'aria-label': label });
  const close = () => dialog.close();
  dialog.append(h('button', { class: 'close', type: 'button', onclick: close }, 'Close'), h('div', { class: 'sheet-body' }, build(close)));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (current === dialog) current = null;
    onClose?.();
  });
  document.body.append(dialog);
  current = dialog;
  dialog.showModal();
  dialog.scrollTop = 0;
  return dialog;
}
