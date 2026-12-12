// Keyboard + mouse input. Keys are tracked as a set; one-shot actions go through a queue
// the game drains each frame. Mouse clicks report canvas coordinates (1280x720 space).
export class Input {
  constructor(canvas, viewW, viewH) {
    this.keys = new Set();
    this.actions = [];
    this.mouse = { x: viewW / 2, y: viewH / 2, down: false };
    this.onFirstGesture = null;
    const gesture = () => { if (this.onFirstGesture) this.onFirstGesture(); };
    window.addEventListener('keydown', (e) => {
      gesture();
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === ' ' || k === 'c') this.actions.push('compass');
        if (k === 'p' || k === 'escape') this.actions.push('pause');
        if (k === 'r') this.actions.push('restart');
        if (k === 'm') this.actions.push('mute');
        if (k === 'enter') this.actions.push('confirm');
      }
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    const toCanvas = (e) => {
      const rect = canvas.getBoundingClientRect();
      return { x: (e.clientX - rect.left) / rect.width * viewW, y: (e.clientY - rect.top) / rect.height * viewH };
    };
    canvas.addEventListener('mousemove', (e) => { Object.assign(this.mouse, toCanvas(e)); });
    canvas.addEventListener('mousedown', (e) => {
      gesture();
      const p = toCanvas(e);
      this.mouse.down = true;
      this.actions.push({ type: e.button === 2 ? 'rightclick' : 'click', x: p.x, y: p.y });
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // Movement vector from WASD / arrow keys, normalized.
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }
  get sprinting() { return this.keys.has('shift'); }
  drainActions() { const a = this.actions; this.actions = []; return a; }
}
