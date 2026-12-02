/**
 * The bench the films sit on.
 *
 * The window rests on a plate ruled like an optical breadboard, the same bench the pocket lab
 * stands on. The pointer carries a lens across it. Under the lens the ruling is magnified and
 * catches the beam; at its edge every line splits into the two colours of the logo's rays, the
 * objective as written and the objective as realized. The faster the lens moves, the further
 * the two pull apart, and they close up again when it comes to rest.
 *
 * One 2D canvas behind the window. It is drawn only while something on it is moving.
 */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

/** A token's colour with an alpha, from the token's own functional notation. */
function alpha(c: string, a: number) {
  const v = clamp(a);
  if (!c) return "transparent";
  if (c.includes("/")) return c.replace(/\/\s*[\d.]+%?\s*\)$/, `/ ${v.toFixed(3)})`);
  return c.endsWith(")") ? `${c.slice(0, -1)} / ${v.toFixed(3)})` : c;
}

type Palette = { line: string; beam: string; written: string; realized: string; light: boolean };

export class Bench {
  private readonly ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  /** One square of the ruling. */
  private readonly pitch = 24;
  /** The ruling starts on the window's corner, so the window sits square on it. */
  private ox = 0;
  private oy = 0;
  private c: Palette = { line: "", beam: "", written: "", realized: "", light: false };

  // the lens: where it is, where the pointer is, how present, how fast
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private tx = 0;
  private ty = 0;
  private a = 0;
  private on = false;
  private speed = 0;
  /**
   * The canvas's pixel ratio ceiling. It starts at 2 and drops to 1 if the lens cannot keep up,
   * which is what happens where the browser draws canvases without the GPU: there a full-width
   * canvas at twice the resolution costs three frames a frame.
   */
  private cap = 2;
  private slow: number[] = [];
  /** How far the bench has slid under the window, following the pointer the other way. */
  private px = 0;
  private py = 0;
  private dirty = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reduced: boolean,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: true })!;
    this.colours();
  }

  /** Re-read the tokens, for a theme change. */
  colours() {
    const s = getComputedStyle(this.canvas);
    const get = (n: string) => s.getPropertyValue(n).trim();
    // The ground's lightness says which theme is on, however it was chosen.
    const L = parseFloat((get("--ground").match(/\(\s*([\d.]+)/) || [])[1] || "0");
    this.c = {
      line: get("--line"),
      beam: get("--beam"),
      written: get("--written"),
      realized: get("--realized"),
      light: L > 0.5,
    };
    this.dirty = true;
  }

  /** The canvas's size in CSS pixels, and the window's top-left corner inside it. */
  size(w: number, h: number, ox: number, oy: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, this.cap || 2);
    if (w !== this.w || h !== this.h || dpr !== this.dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(w * dpr));
      this.canvas.height = Math.max(1, Math.round(h * dpr));
    }
    this.ox = ox;
    this.oy = oy;
    this.dirty = true;
  }

  /** The pointer, in the canvas's CSS pixels. */
  point(x: number, y: number) {
    this.tx = x;
    this.ty = y;
    if (!this.on && this.a < 0.02) {
      // arrive where the pointer is rather than sliding in from the last place it left
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
    }
    this.on = true;
    this.dirty = true;
  }

  leave() {
    this.on = false;
    this.dirty = true;
  }

  /** The lens's radius: a quarter of the bench's height, within reason. */
  private get radius() {
    return clamp(Math.min(this.w, this.h) * 0.24, 104, 200);
  }

  /** Advance the lens by dt seconds and draw if anything changed. */
  tick(dt: number) {
    const was = { x: this.x, y: this.y, a: this.a, s: this.speed, px: this.px, py: this.py };
    if (this.reduced) {
      this.x = this.tx;
      this.y = this.ty;
      this.vx = this.vy = 0;
      this.a = this.on ? 1 : 0;
    } else {
      // A spring a little short of critical damping: the lens trails the hand and settles.
      const k = 150;
      const damp = 2 * Math.sqrt(k) * 0.78;
      let left = clamp(dt, 0, 0.1);
      while (left > 0) {
        const h = Math.min(left, 1 / 120);
        this.vx += (k * (this.tx - this.x) - damp * this.vx) * h;
        this.vy += (k * (this.ty - this.y) - damp * this.vy) * h;
        this.x += this.vx * h;
        this.y += this.vy * h;
        left -= h;
      }
      const goal = this.on ? 1 : 0;
      this.a += (goal - this.a) * (1 - Math.exp(-dt * (this.on ? 7 : 4.5)));
      if (Math.abs(goal - this.a) < 0.002) this.a = goal;
      const s = Math.hypot(this.vx, this.vy);
      this.speed += (s - this.speed) * (1 - Math.exp(-dt * 10));
      if (this.speed < 0.5) this.speed = 0;
      // The window floats a little above the bench: as the pointer crosses it, the ruling
      // underneath slides the other way, a few pixels at most.
      const gx = this.on ? -(this.x - this.w / 2) * 0.024 : 0;
      const gy = this.on ? -(this.y - this.h / 2) * 0.024 : 0;
      const kp = 1 - Math.exp(-dt * 5);
      this.px += (gx - this.px) * kp;
      this.py += (gy - this.py) * kp;
      if (Math.abs(gx - this.px) < 0.01) this.px = gx;
      if (Math.abs(gy - this.py) < 0.01) this.py = gy;
    }
    const moved =
      Math.abs(was.x - this.x) > 0.05 ||
      Math.abs(was.y - this.y) > 0.05 ||
      Math.abs(was.a - this.a) > 0.001 ||
      Math.abs(was.s - this.speed) > 0.5 ||
      Math.abs(was.px - this.px) > 0.02 ||
      Math.abs(was.py - this.py) > 0.02;
    if (moved || this.dirty) this.draw();
    this.dirty = false;
    // Watch the first second or so of a moving lens, once, and step down if it is slow.
    if (moved && this.cap > 1 && this.dpr > 1 && this.a > 0.5 && dt > 0) {
      this.slow.push(dt);
      if (this.slow.length >= 24) {
        const sorted = this.slow.slice().sort((p, q) => p - q);
        if (sorted[sorted.length >> 1] > 0.021) {
          this.cap = 1;
          this.size(this.w, this.h, this.ox, this.oy);
        } else this.cap = 0;
        this.slow = [];
      }
    }
    return moved;
  }

  /** Something is still on its way somewhere. */
  get busy() {
    return (
      this.dirty ||
      this.speed > 0 ||
      Math.abs((this.on ? 1 : 0) - this.a) > 0.002 ||
      Math.hypot(this.tx - this.x, this.ty - this.y) > 0.1 ||
      Math.abs(this.px) + Math.abs(this.py) > 0.02
    );
  }

  // ------------------------------------------------------------------ drawing

  private draw() {
    const { ctx, w, h, dpr, pitch: P, c } = this;
    if (!w || !h || !c.line) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ctx.lineCap = "butt";

    const lens = this.a > 0.003;
    const R = this.radius * (0.82 + 0.18 * smooth(this.a));
    const cx = this.x;
    const cy = this.y;
    // A line one device pixel wide sits on a device pixel's centre when the ratio is odd.
    const off = Math.round(dpr) % 2 === 1 ? 0.5 / dpr : 0;
    const snap = (v: number) => Math.round(v * dpr) / dpr + off;
    const ox = this.ox + this.px;
    const oy = this.oy + this.py;
    const x0 = ox - Math.ceil(ox / P) * P;
    const y0 = oy - Math.ceil(oy / P) * P;

    // The straight ruling, broken where the lens is.
    const base = new Path2D();
    for (let gx = x0; gx <= w; gx += P) {
      const x = snap(gx);
      const d = x - cx;
      if (lens && Math.abs(d) < R) {
        const half = Math.sqrt(R * R - d * d);
        base.moveTo(x, 0);
        base.lineTo(x, cy - half);
        base.moveTo(x, cy + half);
        base.lineTo(x, h);
      } else {
        base.moveTo(x, 0);
        base.lineTo(x, h);
      }
    }
    for (let gy = y0; gy <= h; gy += P) {
      const y = snap(gy);
      const d = y - cy;
      if (lens && Math.abs(d) < R) {
        const half = Math.sqrt(R * R - d * d);
        base.moveTo(0, y);
        base.lineTo(cx - half, y);
        base.moveTo(cx + half, y);
        base.lineTo(w, y);
      } else {
        base.moveTo(0, y);
        base.lineTo(w, y);
      }
    }
    ctx.strokeStyle = c.line;
    ctx.stroke(base);
    if (!lens) return;

    const a = smooth(this.a);
    const pace = smooth(clamp(this.speed / 1500));
    // Magnification at the centre, and how far written and realized are pulled apart.
    const M = 0.6 * a;
    const D = this.reduced ? 0.06 : 0.05 + 0.45 * pace;

    // Inside the lens the same lines, bent: pushed outward near the middle, crowded at the rim.
    const bent = (m: number) => {
      const p = new Path2D();
      const R2 = R * R;
      const map = (sx: number, sy: number) => {
        const dx = sx - cx;
        const dy = sy - cy;
        const q = (dx * dx + dy * dy) / R2;
        const f = q >= 1 ? 1 : 1 + m * (1 - q) * (1 - q);
        return [cx + dx * f, cy + dy * f];
      };
      const step = 3;
      for (let gx = x0; gx <= w; gx += P) {
        const x = snap(gx);
        const d = x - cx;
        if (Math.abs(d) >= R) continue;
        const half = Math.sqrt(R2 - d * d);
        const n = Math.max(2, Math.ceil((2 * half) / step));
        for (let i = 0; i <= n; i++) {
          const [px, py] = map(x, cy - half + (2 * half * i) / n);
          if (i) p.lineTo(px, py);
          else p.moveTo(px, py);
        }
      }
      for (let gy = y0; gy <= h; gy += P) {
        const y = snap(gy);
        const d = y - cy;
        if (Math.abs(d) >= R) continue;
        const half = Math.sqrt(R2 - d * d);
        const n = Math.max(2, Math.ceil((2 * half) / step));
        for (let i = 0; i <= n; i++) {
          const [px, py] = map(cx - half + (2 * half * i) / n, y);
          if (i) p.lineTo(px, py);
          else p.moveTo(px, py);
        }
      }
      return p;
    };

    const ring = (colour: string, peak: number) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      // Strongest toward the rim, where a real lens separates colours most.
      g.addColorStop(0, alpha(colour, 0));
      g.addColorStop(0.38, alpha(colour, peak * 0.12));
      g.addColorStop(0.7, alpha(colour, peak));
      g.addColorStop(0.9, alpha(colour, peak * 0.6));
      g.addColorStop(1, alpha(colour, 0));
      return g;
    };

    // The light the lens gathers, falling on the ruling around it as well as through it. It is
    // what shows when the pointer is over the middle of the window and the lens is hidden.
    const reach = Math.max(w, h) * 0.62;
    const spill = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
    const s0 = c.light ? 0.5 : 0.55;
    spill.addColorStop(0, alpha(c.beam, s0 * a));
    spill.addColorStop(0.3, alpha(c.beam, s0 * 0.45 * a));
    spill.addColorStop(0.62, alpha(c.beam, s0 * 0.14 * a));
    spill.addColorStop(1, alpha(c.beam, 0));
    ctx.strokeStyle = spill;
    ctx.stroke(base);

    // Written and realized first, so the beam-lit line lies over them where they still agree.
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ring(c.written, a);
    ctx.stroke(bent(M * (1 + D)));
    ctx.strokeStyle = ring(c.realized, (c.light ? 0.9 : 1) * a);
    ctx.stroke(bent(M * (1 - D)));

    const lit = bent(M);
    ctx.lineWidth = 1;
    ctx.strokeStyle = c.line;
    ctx.stroke(lit);
    ctx.strokeStyle = spill;
    ctx.stroke(lit);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    core.addColorStop(0, alpha(c.beam, (c.light ? 0.8 : 0.9) * a));
    core.addColorStop(0.55, alpha(c.beam, (c.light ? 0.4 : 0.42) * a));
    core.addColorStop(1, alpha(c.beam, 0));
    ctx.strokeStyle = core;
    ctx.stroke(lit);

    // The glass's edge: a hairline where the ruling crowds, no brighter than the ruling itself.
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.97, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.beam, (c.light ? 0.16 : 0.12) * a);
    ctx.stroke();
  }
}
