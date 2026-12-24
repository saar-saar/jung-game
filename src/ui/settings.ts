import { ACTIONS, assign, clear, keyName, keysFor, TEXT_SIZES, usualKeys, type Action, type Motion, type Settings } from '../engine/settings.ts';
import { h, openSheet } from './dom.ts';

const DOES: Record<Action, string> = {
  up: 'Walk or climb up', down: 'Walk or climb down', left: 'Walk left', right: 'Walk right',
  look: 'Look at something', jump: 'Jump, below ground', map: 'Open the map', notebook: 'Open the notebook',
};
const SIZES = ['Normal', 'Large', 'Larger', 'Largest'];
const MOTION: Record<Motion, string> = { device: 'As my device says', less: 'Less', full: 'All of it' };

interface Hooks {
  /** Something changed: keep it, and put it to use. */
  changed(): void;
  /** Lets you hear how loud the small sounds are. */
  sample(): void;
  about(): void;
}

export function openSettings(settings: Settings, hasKeys: boolean, hooks: Hooks, onClose: () => void) {
  const status = h('p', { class: 'status', role: 'status' }, 'Click a key to change it. Escape can’t be changed: it closes a page, and below ground it wakes you up.');

  /* ---- sound ---- */
  const volumes = ([['music', 'Music', ''], ['air', 'Surroundings', 'water, birds, the fire'], ['small', 'Small sounds', 'steps, doors, voices']] as const).map(([key, name, what]) => {
    const value = h('output', { for: `volume-${key}` }, String(settings[key]));
    const slider = h('input', { type: 'range', id: `volume-${key}`, min: 0, max: 10, step: 1, value: settings[key],
      oninput: () => { settings[key] = Number(slider.value); value.textContent = slider.value; hooks.changed(); },
      onchange: () => { if (key === 'small') hooks.sample(); } });
    return { slider, row: h('div', { class: 'volume' }, h('label', { for: `volume-${key}` }, name, what && h('span', null, what)), slider, value) };
  });
  const sound = h('button', { type: 'button', onclick: () => { settings.sound = !settings.sound; hooks.changed(); showSound(); } });
  const showSound = () => {
    sound.textContent = settings.sound ? 'Sound is on' : 'Sound is off';
    sound.setAttribute('aria-pressed', String(settings.sound));
    for (const { slider } of volumes) slider.disabled = !settings.sound;
  };
  showSound();

  /* ---- one of several ---- */
  const choice = <T,>(label: string, options: [T, string][], get: () => T, set: (v: T) => void) => {
    const buttons = options.map(([v, name]) => h('button', { type: 'button', onclick: () => { set(v); hooks.changed(); show(); } }, name));
    const show = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === get())));
    show();
    return h('div', { class: 'choice', role: 'group', 'aria-label': label }, buttons);
  };

  /* ---- keys ---- */
  let waiting: { action: Action; slot: 0 | 1 } | null = null;
  let caught = ''; // the key just taken, which must not go on to press a button or close the panel
  const chips = new Map<string, HTMLButtonElement>();
  const table = h('table', { class: 'keys' },
    h('thead', { class: 'hidden' }, h('tr', null, h('th', { scope: 'col' }, 'What it does'), h('th', { scope: 'col' }, 'Key'), h('th', { scope: 'col' }, 'Second key'))),
    h('tbody', null, ACTIONS.map((a) => h('tr', null, h('th', { scope: 'row' }, DOES[a]), ([0, 1] as const).map((slot) => {
      const chip = h('button', { type: 'button', onclick: () => {
        waiting = { action: a, slot };
        chip.focus(); // not every browser does this by itself
        showKeys();
        status.textContent = `Press a key for “${DOES[a]}”. Escape leaves it as it is${settings.keys[a][1] ? ', Delete empties it' : ''}.`;
      }, onblur: () => { if (waiting?.action === a && waiting.slot === slot) stop(); } });
      chips.set(`${a}${slot}`, chip);
      return h('td', null, chip);
    })))));
  const showKeys = () => {
    for (const a of ACTIONS) for (const slot of [0, 1] as const) {
      const chip = chips.get(`${a}${slot}`)!;
      const code = settings.keys[a][slot];
      const asked = waiting?.action === a && waiting.slot === slot;
      chip.textContent = asked ? 'Press a key' : code ? keyName(code, settings.names) : 'none';
      chip.classList.toggle('asked', asked);
      chip.classList.toggle('none', !code && !asked);
    }
  };
  const stop = () => { waiting = null; showKeys(); };
  const listen = (e: KeyboardEvent) => {
    if (!waiting) return;
    if (e.code === 'Tab') return; // moves on, and gives up waiting
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    caught = e.code;
    setTimeout(() => { if (caught === e.code) caught = ''; }, 400);
    const { action, slot } = waiting;
    if (e.code === 'Escape') { stop(); status.textContent = 'Left as it was.'; return; }
    const emptying = e.code === 'Delete' || e.code === 'Backspace';
    const o = emptying ? clear(settings.keys, action, slot) : assign(settings.keys, action, slot, e.code);
    const printed = e.key.length === 1 && e.key.trim() ? e.key.toUpperCase() : undefined;
    const name = printed ?? keyName(e.code, settings.names);
    if (o.ok) {
      settings.keys = o.keys;
      if (printed && printed !== keyName(e.code)) settings.names[e.code] = printed; else delete settings.names[e.code];
      hooks.changed();
      status.textContent = emptying ? `“${DOES[action]}” is now on ${keysFor(settings, action)}.`
        : `${name}: ${DOES[action].toLowerCase()}.${o.moved.map((m) => ` “${DOES[m]}” is now on ${keysFor(settings, m)}.`).join('')}`;
    } else if (o.why === 'reserved') status.textContent = `${e.key} can’t be used. It belongs to the browser, or it closes pages.`;
    else if (o.why === 'blind') status.textContent = 'Below ground a shared key jumps. Looking needs one that does nothing else.';
    else status.textContent = emptying ? 'Every action needs at least one key.' : `${name} is the only key for “${DOES[o.action]}”. Give that another one first.`;
    stop();
  };
  showKeys();

  const sheet = openSheet('Settings', 'settings', (close) => [
    h('h2', null, 'Settings'),
    h('h3', null, 'Sound'),
    sound, ...volumes.map((v) => v.row),
    h('h3', null, 'Text'),
    choice('Text size', SIZES.slice(0, TEXT_SIZES.length).map((n, i) => [i, n]), () => settings.text, (v) => { settings.text = v; }),
    h('h3', null, 'Movement'),
    choice('Movement', (Object.keys(MOTION) as Motion[]).map((m) => [m, MOTION[m]]), () => settings.motion, (v) => { settings.motion = v; }),
    h('p', { class: 'quiet' }, 'With less movement the marks don’t bob, the water below doesn’t glitter, and the view doesn’t glide after you.'),
    ...(hasKeys ? [
      h('h3', null, 'Keys'),
      status,
      table,
    ] : []),
    h('div', { class: 'actions' },
      hasKeys && h('button', { type: 'button', onclick: () => { settings.keys = usualKeys(); hooks.changed(); stop(); status.textContent = 'The keys are back to the usual ones.'; } }, 'Usual keys'),
      h('button', { type: 'button', onclick: () => { close(); hooks.about(); } }, 'About and sources')),
    h('p', { class: 'quiet' }, 'Kept in this browser only. Starting over doesn’t change them.'),
  ], onClose);
  sheet.addEventListener('keydown', listen, true);
  sheet.addEventListener('keyup', (e) => { if (e.code === caught) { e.preventDefault(); caught = ''; } }, true);
  sheet.addEventListener('cancel', (e) => { if (waiting || caught === 'Escape') e.preventDefault(); });
}
