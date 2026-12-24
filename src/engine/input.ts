import type { Facing } from '../art/people.ts';
import type { Held } from '../modes/body.ts';
import { actionFor, type Settings } from './settings.ts';

const WAYS = ['up', 'down', 'left', 'right'] as const;

interface Hooks {
  listening(): boolean;
  /** True where you can jump. */
  jumps(): boolean;
  act(): void;
  notebook(): void;
  map(): void;
  /** Escape, outside any panel. */
  wake(): void;
}

/** Held directions, most recent last, so changing direction mid-stride feels right. */
export class Input {
  readonly nothing: Held = { left: false, right: false, up: false, down: false, jump: false };
  private dirs: Facing[] = [];
  private jump = false;
  private readonly hooks: Hooks;

  constructor(settings: Settings, hooks: Hooks) {
    this.hooks = hooks;
    addEventListener('keydown', (e) => {
      if (!hooks.listening() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { if (!e.repeat) hooks.wake(); return; }
      const action = actionFor(settings.keys, e.code, hooks.jumps());
      if (!action) return;
      // On a button these two press the button.
      if (action === 'look' && e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return;
      e.preventDefault();
      if (action === 'look') { if (!e.repeat) hooks.act(); }
      else if (action === 'jump') this.jump = true;
      else if (action === 'map') hooks.map();
      else if (action === 'notebook') hooks.notebook();
      else this.press(action);
    });
    addEventListener('keyup', (e) => {
      for (const f of WAYS) if (settings.keys[f].includes(e.code)) this.release(f);
      if (settings.keys.jump.includes(e.code)) this.jump = false;
    });
    addEventListener('blur', () => this.clear());
  }
  press(f: Facing) { this.release(f); this.dirs.push(f); }
  release(f: Facing) { this.dirs = this.dirs.filter((h) => h !== f); }
  clear() { this.dirs = []; this.jump = false; }
  /** One direction at a time, for walking on squares. */
  get direction(): Facing | null { return this.hooks.listening() ? this.dirs.at(-1) ?? null : null; }
  /** Everything held at once, for running and jumping. Of two opposite keys the latest wins. */
  get all(): Held {
    const wins = (a: Facing, b: Facing) => this.dirs.lastIndexOf(a) > this.dirs.lastIndexOf(b);
    return { left: wins('left', 'right'), right: wins('right', 'left'), up: wins('up', 'down'), down: wins('down', 'up'), jump: this.jump };
  }

  /** On-screen cross and buttons for touch. Sliding a thumb across the cross changes direction. */
  bindTouch(cross: HTMLElement, act: HTMLElement, jump: HTMLElement) {
    let current: Facing | null = null;
    const set = (f: Facing | null) => {
      if (f === current) return;
      if (current) this.release(current);
      current = f;
      if (f) this.press(f);
      cross.dataset.dir = f ?? '';
    };
    const track = (e: PointerEvent) => {
      const r = cross.getBoundingClientRect();
      const [dx, dy] = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
      if (Math.hypot(dx, dy) < 10) return;
      set(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    };
    cross.addEventListener('pointerdown', (e) => { cross.setPointerCapture(e.pointerId); track(e); e.preventDefault(); });
    cross.addEventListener('pointermove', (e) => { if (cross.hasPointerCapture(e.pointerId)) track(e); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) cross.addEventListener(end, () => set(null));
    act.addEventListener('click', () => { if (this.hooks.listening()) this.hooks.act(); });
    jump.addEventListener('pointerdown', (e) => { jump.setPointerCapture(e.pointerId); this.jump = this.hooks.listening(); e.preventDefault(); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) jump.addEventListener(end, () => { this.jump = false; });
  }
}
