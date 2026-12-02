/* reward-lens demo player, v2: the engine.
 *
 * Every chapter is live DOM on a fixed 1440 x 840 screen that is scaled to fit, so the framing
 * holds at every width like a video while text stays sharp. Each chapter is a pure function of its
 * own clock: render(t) can jump to any time. Pause, chapter switching, scrubbing and frame-exact
 * stills (?ch=2&t=7&paused) all rest on that.
 *
 * This file holds what every chapter shares: timing helpers, idempotent DOM writes, a tiny output
 * markup, syntax colouring, the terminal, the pointer, the camera, captions with leader lines,
 * keycaps and the time-lapse pill.
 */
(() => {
  'use strict';

  const RL = (window.RL = window.RL || {});
  const SW = 1440;
  const SH = 840;
  RL.SW = SW;
  RL.SH = SH;
  RL.scenes = RL.scenes || [];

  // ------------------------------------------------------------------ time

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
  const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeIn = x => x * x * x;
  const easeOutBack = x => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };
  const lerp = (a, b, k) => a + (b - a) * k;

  /** 0..1 visibility for something shown on [a, b] with soft edges. */
  function fade(t, a, b, fi = 0.3, fo = 0.3) {
    if (t < a || t > b) return 0;
    return Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
  }

  /** Deterministic noise, so every play is identical. */
  function rnd(i) {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  /** Key times for typing `text` from `start`, with a human rhythm: faster inside words, a beat after spaces. */
  function typeTimes(text, start, base, seed) {
    const out = [];
    let t = start;
    for (let i = 0; i < text.length; i++) {
      const prev = text[i - 1];
      t += base * (0.5 + rnd(seed * 131 + i) * 0.95) + (prev === ' ' ? base * 0.7 : 0) + (prev === '.' || prev === '/' ? base * 0.3 : 0);
      out.push(t);
    }
    return out;
  }

  function typedCount(times, t) {
    let n = 0;
    while (n < times.length && times[n] <= t) n++;
    return n;
  }

  // ------------------------------------------------------------------ DOM

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const px = v => v + 'px';

  function h(tag, cls, html, style) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (style) for (const k in style) {
      if (k.startsWith('--')) e.style.setProperty(k, style[k]);
      else e.style[k] = style[k];
    }
    return e;
  }

  // render(t) runs on every frame; these touch the DOM only when a value really changes.
  function sty(el, prop, v) {
    const c = el.__s || (el.__s = Object.create(null));
    if (c[prop] === v) return;
    c[prop] = v;
    if (prop.charCodeAt(0) === 45) el.style.setProperty(prop, v);
    else el.style[prop] = v;
  }
  function txt(el, s) {
    if (el.__t !== s) { el.__t = s; el.textContent = s; }
  }
  function htm(el, s) {
    if (el.__h !== s) { el.__h = s; el.innerHTML = s; }
  }
  function cls(el, name, on) {
    const c = el.__k || (el.__k = Object.create(null));
    on = !!on;
    if (c[name] === on) return;
    c[name] = on;
    el.classList.toggle(name, on);
  }
  const num = v => (Math.abs(v) < 0.0005 ? '0' : v.toFixed(3));
  const op = (el, v) => sty(el, 'opacity', v >= 0.999 ? '1' : v <= 0.001 ? '0' : v.toFixed(3));
  const vis = (el, on) => sty(el, 'visibility', on ? 'visible' : 'hidden');

  // ------------------------------------------------------------------ output markup

  /** "{r|✘} validity" -> coloured runs. The class list is letters, digits and dashes, so JSON never matches. */
  const MARK = /\{([a-z0-9-]+(?: [a-z0-9-]+)*)\|((?:[^{}\\]|\\.)*)\}/g;
  function mark(s) {
    if (!s) return '';
    let out = '';
    let last = 0;
    s.replace(MARK, (m, c, body, off) => {
      out += esc(s.slice(last, off));
      out += `<span class="${c.split(' ').map(x => 'c-' + x).join(' ')}">${esc(body.replace(/\\(.)/g, '$1'))}</span>`;
      last = off + m.length;
      return m;
    });
    return out + esc(s.slice(last));
  }

  /** The visible text of a markup line. */
  const plain = s => (s || '').replace(MARK, (m, c, body) => body.replace(/\\(.)/g, '$1'));

  // ------------------------------------------------------------------ syntax colouring

  const PY = /(#.*$)|((?:\b[rbfu]{1,2})?"(?:[^"\\]|\\.)*"|(?:\b[rbfu]{1,2})?'(?:[^'\\]|\\.)*')|\b(def|return|with|as|try|except|finally|for|in|if|elif|else|not|and|or|is|import|from|None|True|False|continue|break|lambda|class|raise|pass|while|yield|assert)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Z][A-Z0-9_]{2,})\b|\b([A-Za-z_]\w*)(?=\()|(@[\w.]+)|\b(str|int|float|dict|list|bool|len|set)\b/g;
  function hlPy(s) {
    let out = '';
    let last = 0;
    s.replace(PY, (m, com, str, kw, nm, cst, fn, deco, bi, off) => {
      out += esc(s.slice(last, off));
      const c = com ? 'k-com' : str ? 'k-str' : kw ? 'k-kw' : nm ? 'k-num' : cst ? 'k-const' : fn ? 'k-fn' : deco ? 'k-deco' : 'k-bi';
      out += `<span class="${c}">${esc(m)}</span>`;
      last = off + m.length;
      return m;
    });
    return out + esc(s.slice(last));
  }

  const JS = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?(?:e-?\d+)?)\b|\b(true|false|null)\b/g;
  function hlJson(s) {
    let out = '';
    let last = 0;
    s.replace(JS, (m, str, colon, nm, lit, off) => {
      out += esc(s.slice(last, off));
      if (str) out += `<span class="${colon ? 'k-key' : 'k-str'}">${esc(str)}</span>${colon ? esc(colon) : ''}`;
      else if (nm) out += `<span class="k-num">${esc(m)}</span>`;
      else out += `<span class="k-kw">${esc(m)}</span>`;
      last = off + m.length;
      return m;
    });
    return out + esc(s.slice(last));
  }

  function hlYaml(s) {
    const m = /^(\s*)(- )?([\w.-]+)(:)(.*)$/.exec(s);
    if (/^\s*#/.test(s)) return `<span class="k-com">${esc(s)}</span>`;
    if (!m) return esc(s).replace(/(#.*)$/, '<span class="k-com">$1</span>');
    let rest = m[5];
    let com = '';
    const ci = rest.indexOf(' #');
    if (ci >= 0) { com = rest.slice(ci); rest = rest.slice(0, ci); }
    const val = rest.trim() === '' ? esc(rest) : /^\s*(true|false|\d[\d.]*)\s*$/.test(rest) ? `<span class="k-num">${esc(rest)}</span>` : `<span class="k-str">${esc(rest)}</span>`;
    return `${esc(m[1])}${m[2] ? esc(m[2]) : ''}<span class="k-key">${esc(m[3])}</span>${m[4]}${val}${com ? `<span class="k-com">${esc(com)}</span>` : ''}`;
  }

  // ------------------------------------------------------------------ terminal

  class Term {
    /** host: element to fill. o: { lh, rows, prompt, cols } */
    constructor(host, o) {
      this.lh = o.lh;
      this.view = o.rows;
      this.prompt = o.prompt || '';
      this.viewFn = null;
      this.body = h('div', 'term-body', null, { height: px(o.rows * o.lh), '--lh': px(o.lh) });
      this.content = h('div', 'term-content');
      this.hlLayer = h('div', 'term-hls');
      this.lines = h('div', 'term-lines');
      this.content.append(this.hlLayer, this.lines);
      this.body.append(this.content);
      host.append(this.body);
      this.rows = [];
      this.nodes = [];
      this.keys = [];
      this.hls = [];
      this.caret = h('span', 'caret');
      this.dimKey = '';
      // A progress line redrawn under the output while a command runs, as a CLI does on stderr.
      this.stats = [];
      this.statEl = h('div', 'tl tstat');
      this.content.append(this.statEl);
    }

    /** A progress line under the last row from `from` to `to`; fn(t) gives its markup. */
    status(from, to, fn) {
      this.stats.push({ from, to, fn });
    }

    statusAt(t) {
      for (const s of this.stats) if (t >= s.from && t < s.to) return s;
      return null;
    }

    /** Let the number of visible rows follow the panel's height over time. */
    rowsAt(fn) { this.viewFn = fn; }
    viewRows(t) { return this.viewFn ? this.viewFn(t) : this.view; }

    /** A prompt that appears at `at`, with `text` typed into it from `typeAt`. Returns when typing ends. */
    cmd(at, typeAt, text, base = 0.05, prompt) {
      const times = typeTimes(text, typeAt, base, this.rows.length + 7);
      this.rows.push({ at, cmd: true, text, times, prompt: prompt == null ? this.prompt : prompt });
      return times.length ? times[times.length - 1] : typeAt;
    }

    /** One line of trusted HTML at `at` (sparklines and the like). Returns its row. */
    raw(at, html) {
      this.rows.push({ at, s: html, raw: true });
      return this.rows.length - 1;
    }

    /** One markup line at `at`. Returns its row. */
    line(at, s) {
      this.rows.push({ at, s: s || '' });
      return this.rows.length - 1;
    }

    /** Lines that appear one after another. dt: seconds per line, or (i, line) => seconds. */
    out(at, lines, dt = 0.03) {
      const start = this.rows.length;
      let t = at;
      lines.forEach((s, i) => {
        t += typeof dt === 'function' ? dt(i, s) : dt;
        this.rows.push({ at: t, s: s || '' });
      });
      return { start, end: t };
    }

    /** A row whose content is fn(t) until `until`, then `final`: spinners and counters. */
    live(at, until, fn, final) {
      this.rows.push({ at, until, fn, s: final || '' });
      return this.rows.length - 1;
    }

    /** Scroll so `row` is the top row, from `at`, over `dur` seconds. row null: follow the output. */
    scroll(at, row, dur = 0.8) {
      this.keys.push({ at, row, dur });
      this.keys.sort((a, b) => a.at - b.at);
    }

    highlight(from, to, row, n, tone) {
      const e = h('div', 'hl ' + tone, null, { top: px(row * this.lh), height: px(n * this.lh) });
      this.hlLayer.append(e);
      this.hls.push({ from, to, row, n, e });
    }

    count(t) {
      let n = 0;
      while (n < this.rows.length && this.rows[n].at <= t) n++;
      return n;
    }

    maxTop(t) {
      return Math.max(0, this.count(t) + (this.statusAt(t) ? 1 : 0) - this.viewRows(t));
    }

    top(t, n = this.keys.length) {
      let i = n - 1;
      while (i >= 0 && this.keys[i].at > t) i--;
      if (i < 0) return this.maxTop(t);
      const k = this.keys[i];
      const from = this.top(k.at, i);
      const to = k.row == null ? this.maxTop(t) : Math.min(k.row, Math.max(this.maxTop(t), k.row));
      return lerp(from, to, ease(seg(t, k.at, k.at + k.dur)));
    }

    /** y of a row's centre, relative to the terminal body, at time t. */
    rowY(row, t) {
      return (row - this.top(t)) * this.lh + this.lh / 2;
    }

    active(t) {
      return this.hls.reduce((m, x) => Math.max(m, fade(t, x.from, x.to, 0.35, 0.35)), 0);
    }

    render(t) {
      const n = this.count(t);
      while (this.nodes.length < n) {
        const r = this.rows[this.nodes.length];
        const d = h('div', 'tl');
        if (r.cmd) {
          d.innerHTML = r.prompt;
          r.ty = h('span', 'typed');
          r.k = -1;
          d.append(r.ty);
        }
        this.lines.append(d);
        this.nodes.push(d);
        this.dimKey = '';
      }
      while (this.nodes.length > n) {
        this.nodes.pop().remove();
        this.dimKey = '';
      }
      for (let i = 0; i < n; i++) {
        const r = this.rows[i];
        if (r.cmd) {
          const k = typedCount(r.times, t);
          if (k !== r.k) { r.ty.textContent = r.text.slice(0, k); r.k = k; }
        } else if (r.fn && t < r.until) {
          htm(this.nodes[i], r.fn(t));
        } else {
          htm(this.nodes[i], r.raw ? r.s : mark(r.s));
        }
      }

      const last = n ? this.rows[n - 1] : null;
      if (last && last.cmd) {
        const node = this.nodes[n - 1];
        if (this.caret.parentNode !== node) node.append(this.caret);
        const typing = last.times.length && t >= last.times[0] - 0.08 && t <= last.times[last.times.length - 1] + 0.15;
        cls(this.caret, 'blink', !typing);
        sty(this.caret, 'display', '');
      } else {
        sty(this.caret, 'display', 'none');
      }

      const st = this.statusAt(t);
      sty(this.statEl, 'display', st ? '' : 'none');
      if (st) {
        sty(this.statEl, 'top', px(n * this.lh));
        htm(this.statEl, st.fn(t));
      }

      sty(this.content, 'transform', `translateY(${num(-this.top(t) * this.lh)}px)`);

      // The active highlight, and a dim on every other row so the eye lands on it.
      let act = null;
      let amt = 0;
      for (const x of this.hls) {
        const o = fade(t, x.from, x.to, 0.35, 0.35);
        op(x.e, o);
        if (o > amt) { amt = o; act = x; }
      }
      const key = act ? `${act.row}:${amt.toFixed(2)}:${n}` : `none:${n}`;
      if (key !== this.dimKey) {
        this.dimKey = key;
        for (let i = 0; i < this.nodes.length; i++) {
          const inside = act && i >= act.row && i < act.row + act.n;
          sty(this.nodes[i], 'opacity', act && !inside ? String(1 - 0.6 * amt) : '');
        }
      }
    }
  }

  /** A braille spinner frame for time t. */
  const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
  const spin = (t, rate = 12) => SPIN[Math.floor(Math.max(0, t) * rate) % SPIN.length];

  /** A thin text progress bar, n cells wide. */
  function bar(p, n = 18) {
    const k = Math.round(clamp(p) * n);
    return '━'.repeat(k) + '╌'.repeat(n - k);
  }

  /** A number that counts up between a and b over [t0, t1], formatted with thousands separators. */
  function countUp(t, t0, t1, a, b) {
    const v = Math.round(lerp(a, b, easeOut(seg(t, t0, t1))));
    return v.toLocaleString('en-US');
  }

  // ------------------------------------------------------------------ pointer

  const ARROW = '<svg class="p-arrow" viewBox="0 0 22 26" width="22" height="26" aria-hidden="true"><path d="M2 1.5v19.2l5.1-4.6 3.3 7.4 3.4-1.5-3.3-7.3 6.9-.4z" fill="#fcfaf4" stroke="#080b0a" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const IBEAM = '<svg class="p-text" viewBox="0 0 14 24" width="14" height="24" aria-hidden="true"><path d="M3 2h3.2L7 2.9 7.8 2H11M7 3v18M3 22h3.2L7 21.1l.8.9H11" fill="none" stroke="#080b0a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 2h3.2L7 2.9 7.8 2H11M7 3v18M3 22h3.2L7 21.1l.8.9H11" fill="none" stroke="#fcfaf4" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  class Pointer {
    constructor(layer) {
      this.e = h('div', 'cursor', `${ARROW}${IBEAM}<span class="click"></span>`);
      layer.append(this.e);
      this.ring = this.e.querySelector('.click');
      this.arrow = this.e.querySelector('.p-arrow');
      this.ibeam = this.e.querySelector('.p-text');
      this.x = 0;
      this.y = 0;
    }

    /** Where the pointer is at t, following keys { t, x, y, d, shape, click, hide }. */
    pos(keys, t) {
      let x = keys[0].x;
      let y = keys[0].y;
      for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const d = k.d == null ? 0.8 : k.d;
        const s = k.t - d;
        if (t <= s) break;
        if (t >= k.t) { x = k.x; y = k.y; continue; }
        const p = ease(seg(t, s, k.t));
        const dx = k.x - x;
        const dy = k.y - y;
        const len = Math.hypot(dx, dy) || 1;
        // A slight bow, the way a hand moves a mouse, and a little less of it on short hops.
        const bow = Math.sin(Math.PI * p) * Math.min(34, len * 0.1) * (k.bow == null ? 1 : k.bow);
        x = lerp(x, k.x, p) + (-dy / len) * bow;
        y = lerp(y, k.y, p) + (dx / len) * bow;
        break;
      }
      return { x, y };
    }

    /** forced: {x, y} to sit exactly on (a drag along a chart); holds: [[t0, t1]] with the button down. */
    render(keys, t, forced, holds) {
      if (!keys || !keys.length) { op(this.e, 0); return; }
      const { x, y } = forced || this.pos(keys, t);
      this.x = x;
      this.y = y;
      let shape = 'arrow';
      let hidden = false;
      for (const k of keys) {
        if (k.t - 0.12 > t) break;
        if (k.shape) shape = k.shape;
        if (k.hide != null) hidden = k.hide;
      }
      let press = 1;
      let ringO = 0;
      let ringS = 0.4;
      for (const k of keys) {
        if (!k.click) continue;
        const c = typeof k.click === 'number' ? k.click : k.t;
        if (t >= c && t <= c + 0.5) {
          const p = seg(t, c, c + 0.5);
          ringO = 1 - p;
          ringS = 0.35 + p * 0.9;
          press = t < c + 0.11 ? 0.84 : 1;
        }
      }
      if (holds) for (const [a, b] of holds) if (t >= a && t <= b) press = 0.86;
      const shown = hidden ? 0 : seg(t, keys[0].t, keys[0].t + 0.35);
      op(this.e, shown);
      sty(this.arrow, 'display', shape === 'text' ? 'none' : '');
      sty(this.ibeam, 'display', shape === 'text' ? '' : 'none');
      const ox = shape === 'text' ? 7 : 2;
      const oy = shape === 'text' ? 12 : 1.5;
      sty(this.e, 'transform', `translate(${num(x - ox)}px, ${num(y - oy)}px) scale(${press})`);
      op(this.ring, ringO);
      sty(this.ring, 'transform', `translate(${ox}px, ${oy}px) scale(${ringS.toFixed(3)})`);
    }
  }

  // ------------------------------------------------------------------ camera

  const FULL = [0, 0, SW, SH];

  /** Frames a rectangle of the screen. Keys { t, r: [x, y, w, h] | null for the full screen, d }. */
  class Camera {
    constructor(keys) {
      this.keys = (keys || []).slice().sort((a, b) => a.t - b.t);
      // The frame each move starts from: wherever the previous move had got to at that moment.
      let cur = FULL;
      let prev = null;
      for (const k of this.keys) {
        if (prev) cur = this.lerpR(prev.from, prev.to, ease(seg(k.t, prev.t, prev.t + prev.d)));
        k.from = cur;
        k.to = k.r || FULL;
        k.d = k.d == null ? 1 : k.d;
        prev = k;
      }
    }

    lerpR(a, b, p) {
      return [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p), lerp(a[3], b[3], p)];
    }

    rect(t) {
      let i = this.keys.length - 1;
      while (i >= 0 && this.keys[i].t > t) i--;
      if (i < 0) return FULL;
      const k = this.keys[i];
      return this.lerpR(k.from, k.to, ease(seg(t, k.t, k.t + k.d)));
    }

    /** { k, x, y }: scale and offset that fit rect r to the screen, centred, never past an edge. */
    fit(r) {
      const k = Math.max(1, Math.min(SW / r[2], SH / r[3]));
      let x = SW / 2 - (r[0] + r[2] / 2) * k;
      let y = SH / 2 - (r[1] + r[3] / 2) * k;
      x = clamp(x, SW - SW * k, 0);
      y = clamp(y, SH - SH * k, 0);
      return { k, x, y };
    }

    at(t) { return this.fit(this.rect(t)); }

    /** Screen position of a point in scene coordinates. */
    project(p, t, v = this.at(t)) {
      return { x: p.x * v.k + v.x, y: p.y * v.k + v.y };
    }
  }

  // ------------------------------------------------------------------ tracks

  /** A number animated by keys { t, v, d }: each move starts wherever the last one had got to. */
  class Track {
    constructor(v0, keys, curve = ease) {
      this.v0 = v0;
      this.curve = curve;
      this.keys = (keys || []).slice().sort((a, b) => a.t - b.t);
      let cur = v0;
      let prev = null;
      for (const k of this.keys) {
        k.d = k.d == null ? 0.8 : k.d;
        if (prev) cur = lerp(prev.from, prev.v, curve(seg(k.t, prev.t, prev.t + prev.d)));
        k.from = cur;
        prev = k;
      }
    }
    at(t) {
      let i = this.keys.length - 1;
      while (i >= 0 && this.keys[i].t > t) i--;
      if (i < 0) return this.v0;
      const k = this.keys[i];
      return lerp(k.from, k.v, this.curve(seg(t, k.t, k.t + k.d)));
    }
  }

  // ------------------------------------------------------------------ captions

  /**
   * Narration cards in screen space, so they stay the same size whatever the camera does.
   * A card may point at something in the scene: { at: {x, y} } draws a leader to it.
   */
  class Captions {
    constructor(overlay, list) {
      this.list = list;
      this.svg = overlay.querySelector('svg.leaders');
      for (const c of list) {
        // No label over the words: the leader line already says what the caption is about.
        c.e = h('div', 'cap' + (c.tone ? ' ' + c.tone : ''), `<div class="cb">${c.html}</div>`);
        c.e.style.left = px(c.x);
        if (c.y != null) c.e.style.top = px(c.y);
        if (c.w) c.e.style.width = px(c.w);
        overlay.append(c.e);
        if ((c.at || c.atFn) && !c.noLeader) {
          c.ln = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          c.ln.setAttribute('class', 'leader' + (c.tone ? ' ' + c.tone : ''));
          c.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.dot.setAttribute('class', 'leader-dot' + (c.tone ? ' ' + c.tone : ''));
          c.dot.setAttribute('r', '4');
          this.svg.append(c.ln, c.dot);
        }
      }
    }

    text() {
      return this.list.map(c => c.html.replace(/<[^>]+>/g, '')).join(' ');
    }

    render(t, cam) {
      const v = cam ? cam.at(t) : { k: 1, x: 0, y: 0 };
      for (const c of this.list) {
        const o = fade(t, c.from, c.to, 0.4, 0.3);
        // A card with no y sits level with its target, where the camera will have settled.
        // atFn targets (live elements, in screen space) are placed once, when the card first shows.
        if ((c.y == null || c.auto) && !c.fixed) {
          if (!c.hh) c.hh = c.e.offsetHeight;
          let p = null;
          if (c.atFn) { if (o > 0) p = c.atFn(t); }
          else if (c.at) p = cam ? cam.project(c.at, c.from + 0.9) : c.at;
          if (c.hh && p) {
            c.auto = true;
            c.y = clamp(p.y - c.hh / 2 + (c.dy || 0), 24, SH - c.hh - 24);
            sty(c.e, 'top', px(Math.round(c.y)));
            if (c.atFn) c.fixed = true;
          }
        }
        op(c.e, o);
        sty(c.e, 'transform', `translateY(${num((1 - easeOut(seg(t, c.from, c.from + 0.4))) * 10)}px)`);
        vis(c.e, o > 0);
        if (!c.ln) continue;
        // a card that was never placed (hidden on a narrow screen) has no side to leave from
        if (o <= 0 || c.y == null) {
          c.ln.setAttribute('d', '');
          c.dot.style.opacity = 0;
          continue;
        }
        const tp = c.atFn ? c.atFn(t) : cam ? cam.project(c.at, t, v) : c.at;
        if (!c.hh) c.hh = c.e.offsetHeight;
        const w = c.e.offsetWidth || c.w || 340;
        const hh = c.hh || 90;
        // Leave the card from the side that faces the target.
        let sx;
        let sy;
        if (tp.x < c.x) { sx = c.x; sy = clamp(tp.y, c.y + 18, c.y + hh - 18); }
        else if (tp.x > c.x + w) { sx = c.x + w; sy = clamp(tp.y, c.y + 18, c.y + hh - 18); }
        else { sx = clamp(tp.x, c.x + 18, c.x + w - 18); sy = tp.y < c.y ? c.y : c.y + hh; }
        const draw = easeOut(seg(t, c.from + 0.15, c.from + 0.7));
        const ex = lerp(sx, tp.x, draw);
        const ey = lerp(sy, tp.y, draw);
        const mx = Math.abs(ex - sx) > Math.abs(ey - sy) ? lerp(sx, ex, 0.5) : sx;
        c.ln.setAttribute('d', `M${num(sx)} ${num(sy)} L${num(mx)} ${num(sy)} L${num(ex)} ${num(ey)}`);
        c.ln.style.opacity = o;
        c.dot.setAttribute('cx', num(tp.x));
        c.dot.setAttribute('cy', num(tp.y));
        c.dot.style.opacity = o * seg(t, c.from + 0.55, c.from + 0.75);
      }
    }
  }

  // ------------------------------------------------------------------ keycaps and the time-lapse pill

  class Keys {
    /** list: { at, keys: ['Ctrl', 'Click'], dur } shown bottom centre, in screen space. */
    constructor(overlay, list) {
      this.list = list;
      for (const k of list) {
        k.e = h('div', 'keys', k.keys.map(x => `<kbd>${esc(x)}</kbd>`).join('<span class="plus">+</span>'));
        overlay.append(k.e);
      }
    }
    render(t) {
      for (const k of this.list) {
        const o = fade(t, k.at, k.at + (k.dur || 1.3), 0.15, 0.35);
        op(k.e, o);
        vis(k.e, o > 0);
        sty(k.e, 'transform', `translate(-50%, ${num((1 - easeOut(seg(t, k.at, k.at + 0.25))) * 8)}px)`);
      }
    }
  }

  class Lapse {
    /** { from, to, label, x, y }: says plainly that time is being compressed. */
    constructor(overlay, o) {
      Object.assign(this, o);
      this.e = h('div', 'lapse',
        `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path class="hand" d="M8 8V3.6" stroke-width="1.5" stroke-linecap="round"/></svg><span>${esc(o.label)}</span>`,
        { left: px(o.x), top: px(o.y) });
      this.hand = this.e.querySelector('.hand');
      overlay.append(this.e);
    }
    render(t) {
      const o = fade(t, this.from, this.to, 0.25, 0.25);
      op(this.e, o);
      vis(this.e, o > 0);
      sty(this.hand, 'transform', `rotate(${num(Math.max(0, t - this.from) * 1080 % 360)}deg)`);
    }
  }

  // ------------------------------------------------------------------ export

  RL.util = {
    clamp, seg, ease, easeOut, easeIn, easeOutBack, lerp, fade, rnd, typeTimes, typedCount,
    esc, px, h, sty, txt, htm, cls, op, vis, num, mark, plain, hlPy, hlJson, hlYaml, spin, bar, countUp,
  };
  RL.Term = Term;
  RL.Track = Track;
  RL.Pointer = Pointer;
  RL.Camera = Camera;
  RL.Captions = Captions;
  RL.Keys = Keys;
  RL.Lapse = Lapse;
  RL.FULL = FULL;
  /** Screen coordinates (1440 x 840 space) of a point on a live element, wherever transforms put it. */
  RL.screenPt = (el, fx = 0.5, fy = 0.5) => {
    // Several screens can be live at once (the reel, the lens, a preview), so measure against the
    // screen this element is drawn on.
    const scr = (el.closest('.screen') || el).getBoundingClientRect();
    const k = scr.width / SW || 1;
    const b = el.getBoundingClientRect();
    return { x: (b.left + b.width * fx - scr.left) / k, y: (b.top + b.height * fy - scr.top) / k };
  };
  /** A camera rect centred on (cx, cy) at zoom k. */
  RL.zoomAt = (cx, cy, k) => [cx - SW / (2 * k), cy - SH / (2 * k), SW / k, SH / k];
  /** A camera rect with its top-left corner at (x, y) and zoom k. */
  RL.zoomFrom = (x, y, k) => [x, y, SW / k, SH / k];

  /** Chapters register here in order; the player builds them. */
  RL.chapter = def => RL.scenes.push(def);
})();
