/**
 * The films reel.
 *
 * Six short films share one window that stays put while the reader scrolls. Each film owns a
 * stretch of the scroll. Crossing into the next stretch changes the film, and the change then
 * plays out by itself in a fraction of a second, so wherever the reader stops, the window shows
 * one whole film. The row of names under the window is both the index and the progress: the
 * open film's rule fills as it plays, and pressing or dragging along it moves through the film.
 *
 * Every film is live DOM drawn by `design/films/engine`, a pure function of its own clock, so any
 * frame can be drawn at any moment and the text stays sharp at every size. Behind the window, the
 * bench follows the pointer (`bench.ts`).
 */
import "../../../../design/films/engine/core.js";
import "../../../../design/films/engine/ui.js";
import "../../../../design/films/engine/data.js";
import "../../../../design/films/engine/ch1-audit.js";
import "../../../../design/films/engine/ch2-reach.js";
import "../../../../design/films/engine/ch3-agent.js";
import "../../../../design/films/engine/ch4-trace.js";
import "../../../../design/films/engine/ch5-fix.js";
import "../../../../design/films/engine/ch6-ci.js";
import uiCss from "../../../../design/films/engine/ui.css?inline";
import scenesCss from "../../../../design/films/engine/scenes.css?inline";
import stageCss from "../../../../design/films/engine/stage.css?inline";
import { Bench } from "./bench";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Scene = {
  render(t: number): void;
  duration: number;
  poster: number;
  cam?: any;
  caps?: any;
  keys?: any;
  lapses?: any[];
  cursor?: any;
  cursorAt?: (t: number) => any;
  holds?: any;
  text?: string;
};
type Def = { title: string; sub: string; build(o: { root: HTMLElement; ov: HTMLElement }): Scene };

declare global {
  interface Window {
    RL: any;
  }
}

const SW = 1440;
const SH = 840;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mmss = (s: number) => {
  const v = Math.max(0, Math.floor(s + 0.0001));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};

/** One copy of one film on one screen. */
class Copy {
  readonly screen: HTMLElement;
  readonly scene: Scene;
  private readonly cam: HTMLElement;
  private readonly pointer: any;
  private drawn = "";

  constructor(def: Def, screen: HTMLElement) {
    const { h } = window.RL.util;
    this.screen = screen;
    this.cam = h("div", "cam");
    const root = h("div", "scene");
    const overlay = h("div", "overlay");
    const ov = h("div", "ov");
    ov.innerHTML = `<svg class="leaders" viewBox="0 0 ${SW} ${SH}" aria-hidden="true"></svg>`;
    overlay.append(ov);
    this.cam.append(root);
    screen.append(this.cam, overlay);
    this.scene = def.build({ root, ov });
    this.pointer = new window.RL.Pointer(this.cam);
  }

  draw(t: number) {
    const key = t.toFixed(3);
    if (key === this.drawn) return;
    this.drawn = key;
    const s = this.scene;
    s.render(t);
    const v = s.cam ? s.cam.at(t) : { k: 1, x: 0, y: 0 };
    window.RL.util.sty(this.cam, "transform", `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) scale(${v.k.toFixed(4)})`);
    this.pointer.render(s.cursor, t, s.cursorAt ? s.cursorAt(t) : null, s.holds);
    if (s.caps) s.caps.render(t, s.cam);
    if (s.keys) s.keys.render(t);
    if (s.lapses) s.lapses.forEach((l: any) => l.render(t));
  }

  /** Captions measure themselves once; fonts arriving late change every measurement. */
  remeasure() {
    if (this.scene.caps) for (const c of this.scene.caps.list) c.hh = 0;
    this.drawn = "";
  }
}

type Film = {
  i: number;
  def: Def;
  title: string;
  desc: string;
  frame: HTMLElement;
  main: Copy | null;
  duration: number;
  poster: number;
  text: string;
  t: number;
  seen: boolean;
  ended: boolean;
  /** Parked on its poster frame for a reduced-motion reader; play starts it from the top. */
  posterOnly: boolean;
  /** How present it is in the window, 0 to 1, and which way it came in or went out. */
  e: number;
  dir: number;
};

function stylesheet(): { adopt(root: ShadowRoot): void } {
  const css = `${uiCss}\n${scenesCss}\n${stageCss}`;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return {
      adopt(root) {
        root.adoptedStyleSheets = [sheet];
      },
    };
  } catch {
    return {
      adopt(root) {
        const style = document.createElement("style");
        style.textContent = css;
        root.prepend(style);
      },
    };
  }
}

export function mountReel(section: HTMLElement) {
  const RL = window.RL;
  const defs: Def[] = RL.scenes.slice(0, 6);
  const N = defs.length;
  if (!N) return;

  const q = <T extends Element = HTMLElement>(sel: string) => section.querySelector(sel) as T | null;
  const qa = <T extends Element = HTMLElement>(sel: string) => Array.from(section.querySelectorAll(sel)) as T[];

  const track = q("[data-films-track]");
  const sticky = q("[data-films-sticky]");
  const stage = q("[data-films-stage]");
  const canvas = q<HTMLCanvasElement>("[data-films-bench]");
  const host = q("[data-films-window]");
  const entries = qa<HTMLButtonElement>("[data-film]");
  const scrub = q("[data-films-scrub]");
  const fill = q("[data-films-fill]");
  const pp = q<HTMLButtonElement>("[data-films-pp]");
  const narr = q("[data-films-narr]");
  const srText = q("[data-films-text]");
  if (!track || !sticky || !stage || !host || !pp || !scrub) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const sheet = stylesheet();
  const { sty } = RL.util;

  // ------------------------------------------------------------------ the window and its frames

  const shadow = host.attachShadow({ mode: "open" });
  sheet.adopt(shadow);
  const reel = document.createElement("div");
  reel.className = "reel";
  // The films are pictures to assistive tech: the window's description carries their words once,
  // from the captions.
  reel.setAttribute("aria-hidden", "true");
  shadow.append(reel);

  const films: Film[] = defs.map((def, i) => {
    const frame = document.createElement("div");
    frame.className = "frame off";
    reel.append(frame);
    return {
      i,
      def,
      title: entries[i]?.dataset.title || def.title,
      desc: entries[i]?.querySelector(".films__desc")?.textContent?.trim() || def.sub,
      frame,
      main: null,
      duration: 30,
      poster: 0,
      text: "",
      t: 0,
      seen: false,
      ended: false,
      posterOnly: false,
      e: 0,
      dir: 0,
    };
  });

  function build(f: Film) {
    if (f.main) return f.main;
    const screen = document.createElement("div");
    screen.className = "screen";
    f.frame.append(screen);
    const copy = new Copy(f.def, screen);
    f.main = copy;
    const s = copy.scene;
    f.duration = s.duration;
    f.poster = s.poster;
    f.text = s.caps ? s.caps.text() : "";
    if (reduced && !f.seen) {
      f.t = f.poster;
      f.posterOnly = true;
    }
    copy.draw(f.t);
    return copy;
  }

  // Build the first film now and the rest when the browser is idle, so the first scroll into the
  // section never pays for six builds at once.
  const idle = (fn: () => void) =>
    "requestIdleCallback" in window ? (window as any).requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 60);
  const buildRest = (i: number) => {
    if (i >= N) return;
    idle(() => {
      build(films[i]);
      buildRest(i + 1);
    });
  };

  // ------------------------------------------------------------------ the bench

  const bench = canvas ? new Bench(canvas, reduced) : null;

  function sizeBench() {
    if (!bench || !canvas) return;
    const c = canvas.getBoundingClientRect();
    const w = host!.getBoundingClientRect();
    bench.size(c.width, c.height, w.left - c.left, w.top - c.top);
  }

  stage.addEventListener("pointermove", (e) => {
    if (!bench || !canvas || e.pointerType !== "mouse" || !finePointer.matches) return;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) bench.leave();
    else bench.point(x, y);
    wake();
  });
  stage.addEventListener("pointerleave", () => {
    bench?.leave();
    wake();
  });
  const recolour = () => {
    bench?.colours();
    wake();
  };
  new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", recolour);

  // ------------------------------------------------------------------ geometry

  let W = 0;
  let step = 600;
  let trackTop = 0;
  let stickTop = 0;
  let measured = false;
  /** Where the reader was in the reel, in steps of scroll, at the last scroll or frame. */
  let lastU = NaN;

  function scrollU() {
    return (window.scrollY - (trackTop - stickTop)) / step;
  }

  function measure() {
    const r = host!.getBoundingClientRect();
    W = r.width;
    host!.style.setProperty("--k", (W / SW || 1).toFixed(5));
    host!.toggleAttribute("data-small", W < 620);
    section.toggleAttribute("data-small", W < 620);
    const bar = document.querySelector<HTMLElement>(".nav-shell");
    section.style.setProperty("--films-top", `${Math.round(bar ? bar.getBoundingClientRect().height : 0)}px`);
    stickTop = parseFloat(getComputedStyle(sticky!).top) || 0;
    // The scroll that moves the reel by one film. Long enough that a flick of the wheel does
    // not skip a film, short enough that six films are not a chore to scroll through. It is
    // read from the sticky box (100svh), not the window, so a phone's sliding address bar does
    // not move the films under the reader's thumb.
    step = Math.round(clamp(sticky!.offsetHeight * 0.68, 380, 720));
    track!.style.setProperty("--films-run", `${Math.round((N - 0.2) * step)}px`);
    trackTop = track!.getBoundingClientRect().top + window.scrollY;
    // A resize or a turned phone changes the step and moves the track, but leaves the page's
    // scroll offset where it was, which would put the reader on another film. Keep them on the
    // one they were watching, at the same point of its stretch.
    if (measured && lastU >= 0 && lastU <= N - 0.2) {
      const y = Math.round(trackTop - stickTop + lastU * step);
      if (Math.abs(y - window.scrollY) > 1) window.scrollTo({ top: y, behavior: "instant" });
    }
    measured = true;
    lastU = scrollU();
    for (const f of films) f.main?.remeasure();
    sizeBench();
  }

  // ------------------------------------------------------------------ which film the scroll is on

  /**
   * Film i owns the stretch of scroll from i - 0.1 to i + 0.9 steps (the first and the last run
   * to the ends of the track). A film changes only once the reader is a little way into the next
   * stretch, so a reader resting on a boundary does not see the window flicker between two.
   */
  function pick(u: number) {
    let i = active;
    const slack = 0.06;
    while (i < N - 1 && u >= i + 0.9 + slack) i++;
    while (i > 0 && u < i - 0.1 - slack) i--;
    return i;
  }

  /** A film chosen by name: the window goes straight there while the page scrolls to it. */
  let jump: number | null = null;
  let jumpUntil = 0;

  function scrollToFilm(i: number, smoothScroll = !reduced) {
    trackTop = track!.getBoundingClientRect().top + window.scrollY;
    const y = trackTop - stickTop + (i + 0.4) * step;
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: smoothScroll ? "smooth" : "auto" });
  }

  function goTo(i: number) {
    jump = i;
    jumpUntil = performance.now() + 1600;
    activate(i);
    scrollToFilm(i);
    wake();
  }
  // A reader who scrolls, swipes or keys their own way has taken over from a jump.
  const release = () => {
    jump = null;
  };
  window.addEventListener("wheel", release, { passive: true });
  window.addEventListener("touchstart", release, { passive: true });
  window.addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(e.key)) release();
  });

  // ------------------------------------------------------------------ state

  let active = 0;
  let playing = !reduced;
  let inView = false;
  let shown = false;
  let visible = !document.hidden;
  let raf = 0;
  let last = performance.now();

  function activate(i: number) {
    const f = films[i];
    build(f);
    const prev = active;
    if (i !== prev) {
      f.dir = i > prev ? 1 : -1;
      films[prev].dir = f.dir;
    }
    if (f.ended || !f.seen) {
      const park = reduced && !f.seen;
      f.t = park ? f.poster : 0;
      f.posterOnly = park;
      f.ended = false;
    }
    f.seen = true;
    active = i;
    playing = !reduced;
    entries.forEach((e, j) => {
      e.toggleAttribute("data-active", j === i);
      e.setAttribute("aria-current", j === i ? "true" : "false");
    });
    host!.setAttribute("aria-label", `${f.title}, film ${i + 1} of ${N}`);
    if (srText) srText.textContent = f.text;
    scrub!.style.setProperty("--at", String(i));
    narrKey = "";
    timeKey = "";
  }

  // ------------------------------------------------------------------ controls

  function setPlaying(p: boolean) {
    const f = films[active];
    if (p && (f.ended || f.posterOnly)) {
      f.t = 0;
      f.ended = false;
      f.posterOnly = false;
    }
    playing = p;
    wake();
  }

  function seek(t: number) {
    const f = films[active];
    f.t = clamp(t, 0, f.duration - 0.01);
    f.ended = false;
    f.posterOnly = false;
    wake();
  }

  const toggle = () => setPlaying(!playing || films[active].ended);
  pp.addEventListener("click", toggle);
  host.addEventListener("click", toggle);
  host.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      toggle();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      seek(films[active].t + 5);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seek(films[active].t - 5);
    }
  });

  entries.forEach((e, i) => {
    e.addEventListener("click", () => {
      if (i === active) {
        if (films[i].ended || !playing) setPlaying(true);
        return;
      }
      goTo(i);
    });
  });

  // The open film's rule: press to go to a moment, drag to move through the film.
  let dragging = false;
  const fracAt = (x: number) => {
    const r = scrub.getBoundingClientRect();
    return clamp((x - r.left) / r.width);
  };
  scrub.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    scrub.toggleAttribute("data-drag", true);
    scrub.setPointerCapture(e.pointerId);
    seek(fracAt(e.clientX) * films[active].duration);
  });
  scrub.addEventListener("pointermove", (e) => {
    if (dragging) seek(fracAt(e.clientX) * films[active].duration);
  });
  const endDrag = () => {
    dragging = false;
    scrub.removeAttribute("data-drag");
  };
  scrub.addEventListener("pointerup", endDrag);
  scrub.addEventListener("pointercancel", endDrag);
  scrub.addEventListener("lostpointercapture", endDrag);
  scrub.addEventListener("keydown", (e) => {
    const f = films[active];
    const map: Record<string, number> = {
      ArrowRight: f.t + 5,
      ArrowUp: f.t + 5,
      ArrowLeft: f.t - 5,
      ArrowDown: f.t - 5,
      Home: 0,
      End: f.duration - 0.05,
      PageUp: f.t + 10,
      PageDown: f.t - 10,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    seek(map[e.key]);
  });

  // ------------------------------------------------------------------ narration under a small window

  let narrKey = "";
  function narrate(f: Film) {
    if (!narr || !f.main) return;
    let c: any = null;
    for (const x of f.main.scene.caps?.list || []) if (x.from <= f.t) c = x;
    const key = `${f.i}:${c ? c.from : -1}`;
    if (key === narrKey) return;
    narrKey = key;
    if (c) narr.innerHTML = c.html;
    else narr.textContent = f.desc;
  }

  // ------------------------------------------------------------------ the frame loop

  function layoutFrames(dt: number) {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 9);
    for (const f of films) {
      const goal = f.i === active ? 1 : 0;
      f.e += (goal - f.e) * k;
      if (Math.abs(goal - f.e) < 0.003) f.e = goal;
      if (f.e <= 0) {
        RL.util.cls(f.frame, "off", true);
        continue;
      }
      if (!f.main) build(f);
      RL.util.cls(f.frame, "off", false);
      const u = 1 - f.e;
      // The film coming in rises into place from the side the reader is scrolling toward; the one
      // going out settles back the other way. Both are short moves: this is a cut, softened.
      if (goal) {
        sty(f.frame, "transform", u ? `translate3d(0, ${(f.dir * u * 26).toFixed(2)}px, 0) scale(${(1 - 0.012 * u).toFixed(4)})` : "none");
      } else {
        sty(f.frame, "transform", `translate3d(0, ${(-f.dir * u * 18).toFixed(2)}px, 0) scale(${(1 - 0.02 * u).toFixed(4)})`);
      }
      sty(f.frame, "opacity", f.e >= 1 ? "1" : (f.e * f.e * (3 - 2 * f.e)).toFixed(3));
      sty(f.frame, "zIndex", goal ? "3" : "2");
      f.main!.draw(f.t);
    }
  }

  let timeKey = "";
  function frame(now: number) {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = Math.max(last, now);
    // Read before anything is written this frame: the hero above can change height after load.
    trackTop = track!.getBoundingClientRect().top + window.scrollY;
    lastU = scrollU();

    if (jump !== null && (Math.abs(lastU - (jump + 0.4)) < 0.02 || now > jumpUntil)) jump = null;
    const want = jump ?? pick(lastU);
    if (want !== active) activate(want);

    const f = films[active];
    if (playing && shown && visible && f.main && !f.ended && f.e > 0.6) {
      f.t += dt;
      if (f.t >= f.duration) {
        f.t = f.duration - 0.001;
        f.ended = true;
      }
    }

    layoutFrames(dt);
    bench?.tick(dt);
    narrate(f);

    const p = f.ended ? 1 : f.duration ? f.t / f.duration : 0;
    if (fill) sty(fill, "transform", `scaleX(${clamp(p).toFixed(4)})`);
    const said = `${mmss(f.t)} of ${mmss(f.duration)}`;
    const key = `${active}|${said}`;
    if (timeKey !== key) {
      timeKey = key;
      scrub!.setAttribute("aria-valuemax", String(Math.round(f.duration)));
      scrub!.setAttribute("aria-valuenow", String(Math.round(f.t)));
      scrub!.setAttribute("aria-valuetext", said);
    }
    const state = f.ended ? "ended" : playing ? "playing" : "paused";
    if (pp!.dataset.state !== state) {
      pp!.dataset.state = state;
      pp!.setAttribute("aria-label", state === "playing" ? "Pause" : state === "ended" ? "Play again" : "Play");
    }

    if (inView && visible) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!raf && inView && visible) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  // ------------------------------------------------------------------ wiring

  new IntersectionObserver(
    ([e]) => {
      inView = e.isIntersecting;
      if (inView) wake();
    },
    { threshold: 0 },
  ).observe(track);
  // A film plays only while most of the window is on screen, so nobody misses its start.
  new IntersectionObserver(
    ([e]) => {
      shown = e.isIntersecting && e.intersectionRatio >= 0.6;
      wake();
    },
    { threshold: [0, 0.6, 1] },
  ).observe(host);

  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    wake();
  });
  window.addEventListener(
    "scroll",
    () => {
      lastU = scrollU();
      wake();
    },
    { passive: true },
  );
  new ResizeObserver(() => {
    measure();
    wake();
  }).observe(host);
  window.addEventListener("resize", () => {
    measure();
    wake();
  });
  document.fonts?.ready.then(() => {
    measure();
    wake();
  });

  measure();
  active = clamp(Math.floor(scrollU() + 0.1), 0, N - 1);
  build(films[active]);
  activate(active);
  films[active].e = 1;
  buildRest(0);
  section.toggleAttribute("data-ready", true);
  wake();

  // For the review scripts and the console: jump to a film, read where the reel is.
  (section as any).__films = {
    go: (i: number) => scrollToFilm(i, false),
    at: (i: number) => trackTop - stickTop + (i + 0.4) * step,
    step: () => step,
    seek: (t: number) => seek(t),
    pause: () => setPlaying(false),
    point: (x: number, y: number) => {
      bench?.point(x, y);
      wake();
    },
    state: () => ({
      active,
      playing,
      t: films[active].t,
      duration: films[active].duration,
      presence: films.map((g) => +g.e.toFixed(3)),
      built: films.filter((g) => g.main).length,
    }),
  };
}
