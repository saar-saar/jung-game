import type { Facing } from '../art/people.ts';

const KEYS: Record<string, Facing> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const ACT = ['Space', 'Enter', 'KeyZ'];

/** Held directions, most recent last, so changing direction mid-stride feels right. */
export class Input {
  private held: Facing[] = [];
  private readonly listening: () => boolean;

  constructor(listening: () => boolean, onAct: () => void, onNotebook: () => void) {
    this.listening = listening;
    addEventListener('keydown', (e) => {
      if (!this.listening() || e.ctrlKey || e.metaKey || e.altKey) return;
      const onButton = e.target instanceof HTMLButtonElement;
      const f = KEYS[e.code];
      if (f) { this.press(f); e.preventDefault(); }
      else if (ACT.includes(e.code) && !onButton) { e.preventDefault(); if (!e.repeat) onAct(); }
      else if (e.code === 'KeyN') { e.preventDefault(); onNotebook(); }
    });
    addEventListener('keyup', (e) => { if (KEYS[e.code]) this.release(KEYS[e.code]); });
    addEventListener('blur', () => this.clear());
  }
  press(f: Facing) { this.release(f); this.held.push(f); }
  release(f: Facing) { this.held = this.held.filter((h) => h !== f); }
  clear() { this.held = []; }
  get direction(): Facing | null { return this.listening() ? this.held.at(-1) ?? null : null; }

  /** On-screen cross and button for touch. Sliding a thumb across the cross changes direction. */
  bindTouch(cross: HTMLElement, act: HTMLElement, onAct: () => void) {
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
    act.addEventListener('click', () => { if (this.listening()) onAct(); });
  }
}
