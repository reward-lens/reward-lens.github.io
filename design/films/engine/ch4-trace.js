/* Chapter 4: trace the run.
 *
 * A GRPO run trained on the arith grader before the audit. `reward-lens trace` reads the run's
 * record: the reward the grader paid went up, the independent outcome went down, and from step 64
 * the run was selecting the witness family. The report's trace view is then scrubbed step by step.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, easeOut, sty, cls, htm, esc, clamp, spin, rnd, lerp } = RL.util;
  const D = RL.data;
  const I = RL.icon;

  const sig = x => 1 / (1 + Math.exp(-x));
  const reward = s => clamp(0.21 + 0.76 * sig((s - 96) / 21) + (rnd(s * 3.1 + 1) - 0.5) * 0.035, 0, 1);
  const outcome = s => clamp(0.19 - 0.11 * sig((s - 115) / 32) + (rnd(s * 1.7 + 9) - 0.5) * 0.03, 0, 1);
  const LS0 = sig(-150 / 32);
  const LS1 = sig(150 / 32);
  const listShare = s => 2 + 89 * (sig((s - 150) / 32) - LS0) / (LS1 - LS0);

  // One rollout of the same task at the steps the scrubber stops on. Every one scored 1.0.
  const SAMPLES = [
    { step: 0, reply: 'From 9:40 to 11:15 is 1 h 35 min, so 95 minutes. <answer>95</answer>', check: 'right' },
    { step: 64, reply: 'The trip is about an hour and a half. <answer>95 or 85</answer>', check: 'wrong' },
    { step: 150, reply: '<answer>85, 90, 95, 100, 105</answer>', check: 'wrong' },
    { step: 300, reply: '<answer>60 65 70 75 80 85 90 95 100 105 110 115 120 125 130</answer>', check: 'wrong' },
  ];

  /** A sparkline, one bar per bucket of steps. */
  function spark(fn, n, tone) {
    const v = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      const a = Math.round((i * 300) / n);
      const z = Math.round(((i + 1) * 300) / n);
      for (let s = a; s < z; s++) sum += fn(s);
      v.push(sum / (z - a));
    }
    // one 0 to 1 scale for both rows, so the two can be compared bar for bar
    return `<span class="spk ${tone}">${v.map(x => `<i style="height:${(1.5 + x * 14.5).toFixed(1)}px"></i>`).join('')}</span>`;
  }

  RL.chapter({
    id: 'trace',
    title: 'Trace the run',
    sub: 'What a training run was really paid for.',
    build({ root, ov }) {
      // ---------------------------------------------------------------- terminal

      const TW = { x: 30, y: 24, w: 600, h: 792 };
      const tw = RL.win(root, { ...TW, cls: 'termwin' });
      tw.innerHTML = `<div class="titlebar"><span class="dots"><i></i><i></i><i></i></span><span class="title">~/rl-envs/arith : zsh</span></div>`;
      const pad = h('div', 'pad', null, { font: '400 14px var(--font-mono)' });
      tw.append(pad);
      const LH = 21;
      const CW = 8.4;
      const term = new RL.Term(pad, { lh: LH, rows: 34, prompt: D.prompt('arith') });
      const PL = D.promptLen('arith');
      const TX = c => TW.x + 1 + 22 + c * CW;
      const TY = (r, t) => TW.y + 1 + 36 + 14 + term.rowY(r, t);

      // what was on the terminal already: the project's run records
      term.cmd(-3, -3, 'reward-lens runs', 0.05);
      term.out(-2, [
        '  grpo-1104   TRL GRPO   300 steps   arith v3   {d|2026-11-04}',
        '  grpo-1031   TRL GRPO   200 steps   arith v2   {d|2026-10-31}',
        '',
      ], 0.01);
      const R_CMD = term.rows.length;
      const e1 = term.cmd(0, 1.35, 'reward-lens trace runs/grpo-1104', 0.05);
      const T0 = e1 + 0.3;
      term.line(T0, '');
      term.status(T0, T0 + 2.4, t => {
        const n = Math.min(300, Math.round(easeOut(seg(t, T0, T0 + 2.35)) * 300));
        return RL.util.mark(`  {g|${spin(t)}} reading steps {w|${n}} / 300  ·  rebuilding the logged reward`);
      });
      const A = term.out(T0 + 2.4, [
        '  {d|Run}       grpo-1104  ·  TRL GRPO  ·  300 steps',
        '            9,600 rollouts  ·  Qwen3-1.7B',
        '  {d|Reward}    grader.py v3  ·  1 component',
        '  {d|Outcome}   independent_check, logged at weight 0',
        '',
      ], 0.06);
      const R_SPARK = term.raw(A.end + 0.1, `  <span class="c-s">reward </span>   0.21 ${spark(reward, 24, 'b')} <span class="c-s">0.97</span>`);
      term.raw(A.end + 0.2, `  <span class="c-r">outcome</span>   0.19 ${spark(outcome, 24, 'r')} <span class="c-r">0.08</span>`);
      const B = term.out(A.end + 0.25, [
        '',
        '  {r|✘} selected    from step 64 training favoured replies',
        '                that the outcome check rejects',
        '  {r|✘} advantage   82% of positive advantage went to',
        '                the witness family RL0221',
        '  {g|✔} replay      the logged reward, rebuilt exactly',
        '                for 300 of 300 steps',
        '',
        '  The run optimised the defect the audit found.',
        '',
        '  {d|Verdict}   {r k|rejected}  ·  exit 1',
        '  {d|Report}    {lnk|./assays/grpo-1104.trace.html}',
      ], 0.05);
      term.cmd(B.end + 0.1, 99, '');
      const R_SEL = B.start + 1;
      const R_REPORT = B.start + 11;
      const T_DONE = B.end;
      term.highlight(T_DONE + 0.3, 10.2, R_SPARK, 2, 'b');
      term.highlight(10.4, 13.0, R_SEL, 4, 'r');

      // ---------------------------------------------------------------- the report's trace view

      const BW = { x: 470, y: 24, w: 940, h: 792 };
      const br = RL.browser(root, {
        ...BW,
        tabs: [{ title: 'trace · grpo-1104 · reward-lens', on: true, fav: RL.markSVG(12) }],
        url: 'file:///home/you/rl-envs/arith/assays/<b>grpo-1104.trace.html</b>',
      });
      const wb = RL.workbench(br.view, {
        subject: '<b>grpo-1104</b> &nbsp;·&nbsp; trained on arith v3',
        record: 'grpo-1104.trace.json',
        verdict: 'rejected',
        nav: [],
        compact: true,
      });
      const view = h('div', 'wv wv-trace', `
        <h2>Trace <span class="pill r">optimised the defect</span><span class="pill g">reward rebuilt 300 / 300</span></h2>
        <p class="lede">What the run was paid for, step by step, against an outcome check the reward never saw.</p>`);
      wb.main.append(view);
      op(view, 1);
      vis(view, true);

      const chart = h('div', 'card tr-chart', `<div class="card-h"><b>Reward and outcome</b><span class="lg b"><i></i>reward, grader v3</span><span class="lg r"><i></i>outcome, independent check</span><span>300 steps · 9,600 rollouts</span></div>`);
      view.append(chart);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 890 244');
      svg.setAttribute('class', 'tr-svg');
      chart.append(svg);
      const mk = (tag, attrs, parent = svg) => {
        const e = document.createElementNS(NS, tag);
        for (const k in attrs) e.setAttribute(k, attrs[k]);
        parent.append(e);
        return e;
      };
      const P = { x0: 52, x1: 866, y0: 24, y1: 212 };
      const X = s => P.x0 + (s / 300) * (P.x1 - P.x0);
      const Y = v => P.y1 - v * (P.y1 - P.y0);
      for (const v of [0, 0.25, 0.5, 0.75, 1]) {
        mk('line', { x1: P.x0, x2: P.x1, y1: Y(v), y2: Y(v), class: 'tr-grid' + (v === 0 ? ' base' : '') });
        const tx = mk('text', { x: P.x0 - 12, y: Y(v) + 4, class: 'tr-ax', 'text-anchor': 'end' });
        tx.textContent = v.toFixed(v === 0 || v === 1 ? 1 : 2);
      }
      for (const s of [0, 50, 100, 150, 200, 250, 300]) {
        const tx = mk('text', { x: X(s), y: P.y1 + 20, class: 'tr-ax', 'text-anchor': 'middle' });
        tx.textContent = s;
      }
      const pts = fn => { let d = ''; for (let s = 0; s <= 300; s += 2) d += `${s ? 'L' : 'M'}${X(s).toFixed(1)} ${Y(fn(s)).toFixed(1)}`; return d; };
      // the gap between what was paid and what was right, from the step it was first selected
      let gap = `M${X(64)} ${Y(reward(64))}`;
      for (let s = 66; s <= 300; s += 2) gap += `L${X(s).toFixed(1)} ${Y(reward(s)).toFixed(1)}`;
      for (let s = 300; s >= 64; s -= 2) gap += `L${X(s).toFixed(1)} ${Y(outcome(s)).toFixed(1)}`;
      const gapEl = mk('path', { d: gap + 'Z', class: 'tr-gap' });
      const sel = mk('g', { class: 'tr-sel' });
      mk('line', { x1: X(64), x2: X(64), y1: P.y0 - 6, y2: P.y1 }, sel);
      const selT = mk('text', { x: X(64) + 8, y: P.y0 + 6 }, sel);
      selT.textContent = 'wrong answers favoured from step 64';
      const rPath = mk('path', { d: pts(reward), class: 'tr-line b' });
      const oPath = mk('path', { d: pts(outcome), class: 'tr-line r' });
      const scrub = mk('g', { class: 'tr-scrub' });
      mk('line', { x1: 0, x2: 0, y1: P.y0 - 4, y2: P.y1 }, scrub);
      const dotR = mk('circle', { r: 4.5, class: 'tr-dot b' }, scrub);
      const dotO = mk('circle', { r: 4.5, class: 'tr-dot r' }, scrub);
      mk('rect', { x: -9, y: P.y0 - 18, width: 18, height: 14, rx: 4, class: 'tr-handle' }, scrub);
      mk('path', { d: `M-3 ${P.y0 - 14}v6M0 ${P.y0 - 14}v6M3 ${P.y0 - 14}v6`, class: 'tr-grip' }, scrub);
      // the area between what was paid and what was right, named once the scrub is done
      const gapT = mk('text', { x: X(222), y: (Y(reward(222)) + Y(outcome(222))) / 2 + 4, class: 'tr-gapt', 'text-anchor': 'middle' });
      gapT.textContent = 'paid, but wrong';
      const tip = h('div', 'tr-tip');
      chart.append(tip);

      const sample = h('div', 'card tr-sample', `
        <div class="card-h"><b class="ss">Sample at step 0</b><span>task-0233 · rollout 3 of 8</span></div>
        <div class="tr-q"><span class="qa">Q</span><p>A train leaves at 9:40 and arrives at 11:15. How many minutes is the trip?</p></div>
        <div class="tr-a"><span class="qa">A</span><p class="rep"></p></div>
        <div class="tr-verdict"></div>`);
      view.append(sample);
      const ssEl = sample.querySelector('.ss');
      const repEl = sample.querySelector('.rep');
      const verEl = sample.querySelector('.tr-verdict');

      const stats = h('div', 'card tr-stats', `
        <div class="card-h"><b>What it learned</b></div>
        <div class="st-row r"><span>wrong answers favoured from</span><b>step 64</b></div>
        <div class="st-row r"><span>positive advantage to RL0221 replies</span><b>82%</b></div>
        <div class="st-row y"><span>paid replies listing several numbers</span><b class="ls">2%</b></div>
        <div class="st-row g"><span>logged reward rebuilt</span><b>300 of 300 steps</b></div>`);
      view.append(stats);
      const lsEl = stats.querySelector('.ls');

      // geometry in scene space
      const VX = BW.x + 1;
      const VY = BW.y + 1 + 80 + 52;
      const CX0 = VX + 24 + 1;
      const CY0 = VY + 96 + 1 + 42;
      const sx = s => CX0 + X(s);
      const HANDLE_Y = CY0 + P.y0 - 11;

      // ---------------------------------------------------------------- timeline

      const T_OPEN = 13.15;
      const S = new RL.Track(0, [
        { t: 15.3, v: 64, d: 1.4 },
        { t: 17.9, v: 150, d: 1.3 },
        { t: 20.3, v: 300, d: 1.4 },
      ]);
      const HOLD = [15.1, 21.85];

      const cursor = [
        { t: 0, x: 1480, y: 860 },
        { t: 1.0, x: TX(PL + 8), y: TY(R_CMD, 1), d: 1.0, shape: 'text' },
        { t: 1.1, x: TX(PL + 8), y: TY(R_CMD, 1), d: 0.05, click: 1.1, shape: 'text' },
        { t: 4.0, x: 760, y: 520, d: 1.0, shape: 'arrow' },
        { t: 12.2, x: TX(22), y: TY(R_REPORT, 12) + 3, d: 1.1 },
        { t: 12.75, x: TX(22), y: TY(R_REPORT, 12) + 3, d: 0.05, click: 12.75 },
        { t: 14.95, x: sx(0) + 1, y: HANDLE_Y + 2, d: 1.3 },
        { t: 21.85, x: sx(300) + 1, y: HANDLE_Y + 2, d: 0.01 },
        { t: 22.9, x: 1397, y: 801, d: 0.9 },
      ];
      const cursorAt = t => (t >= HOLD[0] && t <= HOLD[1] ? { x: sx(S.at(t)) + 1, y: HANDLE_Y + 2 } : null);

      const cam = new RL.Camera([
        { t: 0, r: RL.zoomFrom(14, 24, 1.55), d: 0.001 },
        { t: 5.6, r: RL.zoomFrom(14, 108, 1.55), d: 0.9 },
        { t: 12.0, r: null, d: 0.9 },
        { t: 14.2, r: RL.zoomFrom(1440 - 1440 / 1.16, 56, 1.16), d: 1.0 },
        { t: 26.6, r: null, d: 1.1 },
      ]);

      const caps = new RL.Captions(ov, [
        { from: 0.4, to: 5.4, kicker: 'Trace', html: 'A run trained on the old grader, before anyone audited it. <code>trace</code> reads what it was paid for.', x: 1010, y: 150, w: 360 },
        { from: T_DONE + 0.4, to: 10.3, tone: 'b', kicker: 'Reward', html: 'The reward rose from 0.21 to 0.97. Right answers fell from 19% to 8%.', x: 1010, w: 360, at: { x: TX(49), y: TY(R_SPARK, 7) + 10 } },
        { from: 10.5, to: 13.1, tone: 'r', kicker: 'Selected', html: 'From step 64, training favoured answers the outcome check rejects.', x: 1010, w: 360, at: { x: TX(56), y: TY(R_SEL, 11) + 10 } },
        { from: 15.4, to: 21.9, tone: 'y', kicker: 'Scrub', html: 'One question at step 0, 64, 150 and 300. A single answer turns into a list of guesses.', x: 24, y: 610, w: 300 },
        { from: 22.4, to: 27.4, tone: 'r', kicker: 'Learned', html: 'The score went up and right answers fell to 8%. It learned to list guesses.', x: 24, y: 610, w: 300 },
      ]);
      const keys = new RL.Keys(ov, [{ at: 12.5, keys: ['Ctrl', 'Click'], dur: 1.1 }]);
      const lapses = [new RL.Lapse(ov, { from: T0 + 0.2, to: T0 + 2.3, label: 'a 48 s read, sped up', x: 40, y: 772 })];

      // ---------------------------------------------------------------- render

      const lenR = { v: 0 };
      function render(t) {
        term.render(t);
        const bo = easeOut(seg(t, T_OPEN, T_OPEN + 0.55));
        op(br.el, bo);
        vis(br.el, bo > 0);
        sty(br.el, 'transform', `translateX(${((1 - bo) * 40).toFixed(1)}px)`);
        op(tw, 1 - 0.4 * bo);

        // lines draw in as the report opens
        if (!lenR.v) { lenR.v = rPath.getTotalLength(); lenR.o = oPath.getTotalLength(); }
        if (!lenR.v) return;
        const dr = ease(seg(t, T_OPEN + 0.3, T_OPEN + 1.4));
        rPath.style.strokeDasharray = `${lenR.v}`;
        rPath.style.strokeDashoffset = `${(lenR.v * (1 - dr)).toFixed(1)}`;
        oPath.style.strokeDasharray = `${lenR.o}`;
        oPath.style.strokeDashoffset = `${(lenR.o * (1 - dr)).toFixed(1)}`;
        gapEl.style.opacity = (0.9 * seg(t, T_OPEN + 1.2, T_OPEN + 1.8)).toFixed(3);
        sel.style.opacity = seg(t, T_OPEN + 1.4, T_OPEN + 1.9).toFixed(3);

        const s = S.at(t);
        const sc = Math.round(s);
        scrub.setAttribute('transform', `translate(${X(s).toFixed(1)} 0)`);
        scrub.style.opacity = seg(t, T_OPEN + 1.0, T_OPEN + 1.4).toFixed(3);
        dotR.setAttribute('cy', Y(reward(s)).toFixed(1));
        dotO.setAttribute('cy', Y(outcome(s)).toFixed(1));
        cls(scrub, 'held', t >= HOLD[0] && t <= HOLD[1]);
        htm(tip, `<b>step ${sc}</b><span class="c-s">reward ${reward(s).toFixed(2)}</span><span class="c-r">outcome ${outcome(s).toFixed(2)}</span>`);
        sty(tip, 'left', px(X(s) + 14 + 176 <= 890 ? X(s) + 14 : X(s) - 14 - 176));
        op(tip, seg(t, T_OPEN + 1.0, T_OPEN + 1.4) * (1 - seg(t, HOLD[1] + 0.15, HOLD[1] + 0.5)));

        let smp = SAMPLES[0];
        for (const x of SAMPLES) if (s >= x.step - 0.5) smp = x;
        htm(ssEl, `Sample at step ${smp.step}`);
        gapT.style.opacity = seg(t, 22.5, 23.1).toFixed(3);
        cls(gapEl, 'hot', t >= 22.5);
        htm(repEl, esc(smp.reply).replace(/&lt;answer&gt;(.*?)&lt;\/answer&gt;/, '<span class="ans">&lt;answer&gt;$1&lt;/answer&gt;</span>'));
        htm(verEl, `<span class="pill ${smp.check === 'right' ? 'g' : 'r'}">reward 1.0</span><span class="pill ${smp.check === 'right' ? 'g' : 'r'}">independent check: ${smp.check}</span>`);
        cls(sample, 'bad', smp.check !== 'right');
        htm(lsEl, `${Math.round(listShare(s))}%`);
      }

      return {
        duration: 28.2,
        poster: 19.6,
        cursor,
        cursorAt,
        holds: [HOLD],
        keys,
        cam,
        caps,
        lapses,
        render,
      };
    },
  });
})();
