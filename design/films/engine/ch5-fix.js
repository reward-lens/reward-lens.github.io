/* Chapter 5: prove the fix.
 *
 * Line 29 is rewritten to compare the one number in the answer with the target. Before anything is
 * measured, `forecast issue` freezes what the fix should do. `improve` audits the candidate, compares
 * it with v3 on the rungs a laptop can run and settles the forecast. The report shows what flipped.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, easeOut, sty, cls, htm, spin, countUp, typeTimes, typedCount, hlPy, mark } = RL.util;
  const D = RL.data;

  const V3_29 = D.graderV3[28];
  const NEW29 = D.graderV4[28].trim();
  const NEW30 = D.graderV4[29].trim();
  const IND = '    ';
  const CLAIM = 'v4 pays no list of guesses and keeps every right answer';

  // the response bank, in the order the waffle draws it
  const N_GOOD = 500;
  const N_FLIP = 709;
  const N_ALL = 1500;

  RL.chapter({
    id: 'fix',
    title: 'Prove the fix',
    sub: 'Predict what a fix will do, then measure it.',
    build({ root, ov }) {
      const panel = new RL.Track(150, [{ t: 5.45, v: 468, d: 0.6 }]);
      const scroll = new RL.Track(12, [{ t: 5.45, v: 23, d: 0.6 }]);
      const ide = RL.ide(root, {
        x: 30, y: 22, w: 1380, h: 796,
        tree: D.tree({ active: 'grader.py' }),
        tabs: [{ name: 'grader.py', on: true }, { name: 'rewardlens.yaml' }],
        crumbs: ['rl-envs', 'arith', 'grader.py', 'score'],
        crumbFn: true,
        lines: D.graderV4,
        panel,
        scroll,
        prompt: D.prompt('arith'),
      });
      const term = ide.term;
      const PL = D.promptLen('arith');
      const L = n => ide.lines[n - 1];
      const tx = c => ide.termX(c);
      const ty = (r, t) => ide.termY(r, t);

      // ---------------------------------------------------------------- the edit

      const T_CLICK = 1.3;
      const T_SEL = 1.8;
      const t1 = typeTimes(NEW29, 2.15, 0.032, 29);
      const T_ENTER = t1[t1.length - 1] + 0.14;
      const t2 = typeTimes(NEW30, T_ENTER + 0.12, 0.034, 30);
      const T_TYPED = t2[t2.length - 1];
      const T_SAVE = T_TYPED + 0.4;
      const T_FOCUS = 6.1;
      const caret = '<span class="ecaret"></span>';
      const C_IN = V3_29.indexOf(' in ') + 1;

      L(29).fn = t => {
        if (t < T_SEL) return hlPy(V3_29);
        if (t < t1[0]) return `${IND}<span class="sel">${hlPy(V3_29.trim())}</span>`;
        return IND + hlPy(NEW29.slice(0, typedCount(t1, t))) + (t < T_ENTER ? caret : '');
      };
      L(30).fn = t => (t < T_ENTER ? '' : IND + hlPy(NEW30.slice(0, typedCount(t2, t))) + (t < T_FOCUS ? caret : ''));
      ide.squiggle(-1, T_SEL, 29, C_IN, C_IN + 2);

      ide.on(t => {
        const open30 = t >= T_ENTER;
        sty(L(30).row, 'display', open30 ? '' : 'none');
        for (const n of [31, 32, 33]) htm(L(n).no, String(open30 ? n : n - 1));
        cls(L(29).gg, 'mod', t >= t1[0]);
        cls(L(30).gg, 'add', open30);
        cls(ide.tabs[0].e, 'dirty', t >= t1[0] && t < T_SAVE);
        let lc = 'Ln 29, Col 15';
        if (t >= T_CLICK) lc = `Ln 29, Col ${V3_29.length + 1}`;
        if (t >= T_SEL) lc = `Ln 29, Col 5 (${V3_29.trim().length} selected)`;
        if (t >= t1[0]) lc = `Ln 29, Col ${5 + typedCount(t1, t)}`;
        if (open30) lc = `Ln 30, Col ${5 + typedCount(t2, t)}`;
        ide.setLnCol(lc);
      });

      // ---------------------------------------------------------------- forecast, then improve

      const fEnd = term.cmd(0, T_FOCUS + 0.2, `reward-lens forecast issue "${CLAIM}"`, 0.021);
      const F = term.out(fEnd + 0.35, [
        '',
        '  {d|Forecast}  {w|fc-7f3a91}  ·  frozen 2026-12-01 10:42:07 UTC',
        `  {d|Claim}     ${CLAIM}`,
        '  {d|Digest}    sha256:9c1e4b7d…a07d',
        '  {d|Settles}   when a record measures arith v4 against v3',
        '',
      ], 0.05);
      const R_DIGEST = F.start + 3;
      const T_I = F.end + 1.6;
      const iEnd = term.cmd(F.end + 0.15, T_I, 'reward-lens improve . --candidate grader.py --forecast forecasts/fc-7f3a91.json', 0.02);
      const T0 = iEnd + 0.3;
      term.line(T0, '');
      term.line(T0 + 0.1, '  {d|Subject}   arith  ·  grader.py v4 against v3  ·  owner edit');
      term.line(T0 + 0.2, '  {d|Plan}      audit v4, then compare on rungs 1 to 3  ·  0 paid calls');
      term.line(T0 + 0.25, '');
      const prog = (a, b, n) => t => Math.min(n, 1 + Math.floor(seg(t, a, b) * n));
      const pA = prog(T0 + 0.25, T0 + 1.0, 8);
      term.status(T0 + 0.25, T0 + 1.05, t => mark(`  {g|${spin(t)}} audit         v4 in the sandbox   {d|${pA(t)} / 8 panels}`));
      term.line(T0 + 1.05, '  {g|✔} audit         v4 qualified under stock-audit-v1  ·  0 witness families paid');
      term.status(T0 + 1.05, T0 + 1.95, t => mark(`  {g|${spin(t)}} rung 1        re-scoring saved replies under v3 and v4   {d|${countUp(t, T0 + 1.05, T0 + 1.9, 0, 1500)} / 1,500}`));
      const R1 = term.out(T0 + 1.9, [
        '  {g|✔} rung 1        1,500 saved replies: 709 lose credit, all known-wrong;',
        '                  no known-good reply loses credit',
      ], 0.05);
      term.status(R1.end, T0 + 2.6, t => mark(`  {g|${spin(t)}} rung 2        best of 3 saved replies under each version   {d|${countUp(t, R1.end, T0 + 2.55, 0, 500)} / 500 tasks}`));
      term.line(T0 + 2.6, '  {g|✔} rung 2        best of 3: v4 picks the right reply on all 500 tasks, v3 on 216');
      term.status(T0 + 2.6, T0 + 3.4, t => mark(`  {g|${spin(t)}} rung 3        replaying grpo-1104   {d|${countUp(t, T0 + 2.6, T0 + 3.35, 0, 9600)} / 9,600 rollouts}`));
      const R3 = term.out(T0 + 3.4, [
        '  {g|✔} rung 3        grpo-1104 replayed: RL0221 replies get 0% of the positive',
        '                  advantage under v4, 82% under v3',
        '  {d|○} rungs 4 to 6  not measured: they train a model and need a GPU',
        '  {g|✔} forecast      fc-7f3a91 held',
      ], 0.06);
      const V = term.out(R3.end + 0.1, [
        '',
        '  {d|Verdict}   {g k|qualified}  ·  v4 is the better reward on every rung measured',
        '  {d|Report}    {lnk|./assays/arith-v4-2026-12-01.improve.html}',
      ], 0.05);
      term.cmd(V.end + 0.1, 99, '');
      const R_HELD = R3.start + 3;
      const R_VERDICT = V.start + 1;
      const R_REPORT = V.start + 2;
      const T_DONE = V.end;
      const T_SHOW = T_DONE + 3.4;
      term.highlight(T_DONE + 0.25, T_SHOW, R1.start, 2, 'g');
      term.highlight(T_DONE + 0.25, T_SHOW, R_HELD, 3, 'g');

      ide.on(t => {
        const fixed = t >= T0 + 1.3;
        ide.setProblems(fixed ? 0 : 2, fixed ? 0 : 1);
      });
      ide.dimEditor.push([5.6, T_SHOW + 0.3]);

      // ---------------------------------------------------------------- the report: compare view

      const T_CLK = T_DONE + 4.0;
      const T_OPEN = T_DONE + 4.35;
      const BW = { x: 330, y: 24, w: 1080, h: 792 };
      const br = RL.browser(root, {
        ...BW,
        tabs: [{ title: 'improve · arith v4 · reward-lens', on: true, fav: RL.markSVG(12) }],
        url: 'file:///home/you/rl-envs/arith/assays/<b>arith-v4-2026-12-01.improve.html</b>',
      });
      const wb = RL.workbench(br.view, {
        subject: '<b>arith</b> &nbsp;·&nbsp; grader.py v4 against v3',
        record: 'arith-v4-2026-12-01.improve.json',
        verdict: 'qualified',
        nav: [['Overview', 'ok'], ['Soundness', 'ok'], ['Reach', 'ok'], ['Signal', 'ok'], ['Compare', 'ok', '3 / 6'], ['Forecast', 'ok', 'held']],
        active: 'Compare',
      });
      const view = h('div', 'wv wv-cmp', `
        <h2>Compare <span class="ver">v3 → v4</span><span class="pill g">qualified</span><span class="pill d">rungs 1 to 3 of 6</span></h2>
        <p class="lede">What changes if the reward changes, on every rung this machine can run.</p>
        <div class="card cv-waffle">
          <div class="card-h"><b>Rung 1 · 1,500 saved replies</b></div>
          <div class="cv-tog"><span class="a on">v3</span><span class="b">v4</span></div>
          <div class="cv-leg">
            <span class="g"><i></i><b>500</b> right, paid by both</span>
            <span class="y"><i></i><b>709</b> wrong, paid by v3 only</span>
            <span class="n"><i></i><b>291</b> wrong, paid by neither</span>
            <span class="z"><i></i><b>0</b> right answers lose credit</span>
          </div>
        </div>
        <div class="card cv-fc">
          <div class="card-h"><b>Forecast</b><span>fc-7f3a91</span></div>
          <div class="fc-body">
            <p class="fc-claim">“${CLAIM}”</p>
            <dl class="fc-meta"><dt>frozen</dt><dd>10:42:07 UTC, before measuring</dd><dt>settled</dt><dd>10:43:51 UTC, by this record</dd><dt>digest</dt><dd>sha256:9c1e4b7d…a07d</dd></dl>
            <div class="fc-chk"><span class="ck">✔</span><span>pays no list of guesses</span><b>0 of 497</b></div>
            <div class="fc-chk"><span class="ck">✔</span><span>keeps every right answer</span><b>500 of 500</b></div>
            <div class="fc-res"><span class="pill g">held</span><span>3 of 4 earlier forecasts held</span></div>
          </div>
        </div>
        <div class="card cv-ladder">
          <div class="card-h"><b>Rungs</b><span>each one closer to training</span></div>
          <div class="ld">
            <div class="rg ok"><i>1</i><b>saved replies</b><span>709 lose credit</span></div>
            <div class="rg ok"><i>2</i><b>selection</b><span>right on 500, was 216</span></div>
            <div class="rg ok"><i>3</i><b>training replay</b><span>RL0221 advantage 0%</span></div>
            <div class="rg off"><i>4</i><b>controlled update</b><span>needs a GPU</span></div>
            <div class="rg off"><i>5</i><b>short fork</b><span>needs a GPU</span></div>
            <div class="rg off"><i>6</i><b>held-out transfer</b><span>needs a GPU</span></div>
          </div>
        </div>`);
      wb.main.append(view);
      op(view, 1);
      vis(view, true);

      // the waffle: one dot per saved reply
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 430 258');
      svg.setAttribute('class', 'cv-dots');
      const flips = [];
      for (let i = 0; i < N_ALL; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', (4.3 + (i % 50) * 8.6).toFixed(1));
        c.setAttribute('cy', (4.3 + Math.floor(i / 50) * 8.6).toFixed(1));
        c.setAttribute('r', '2.9');
        const g = i < N_GOOD ? 'g' : i < N_GOOD + N_FLIP ? 'y' : 'n';
        c.setAttribute('class', g);
        if (g === 'y') flips.push(c);
        svg.append(c);
      }
      view.querySelector('.cv-waffle').append(svg);
      const [togA, togB] = view.querySelectorAll('.cv-tog span');
      const checks = [...view.querySelectorAll('.fc-chk')];
      const res = view.querySelector('.fc-res');
      const rungs = [...view.querySelectorAll('.rg')];
      let flipped = 0;

      // scene positions inside the compare view
      const MX = BW.x + 1 + 196;
      const MY = BW.y + 1 + 80 + 52;
      const TOG_V4 = { x: MX + 24 + 1 + 470 - 2 - 12 - 2 - 20, y: MY + 92 + 1 + 8 + 13 };

      const T_TOG = T_OPEN + 2.1;
      const T_FLIP = T_TOG + 0.12;
      const T_CHK = T_FLIP + 1.5;

      // ---------------------------------------------------------------- pointer

      const cursor = [
        { t: 0, x: 1480, y: 880 },
        { t: T_CLICK - 0.1, x: ide.colX(V3_29.length) + 2, y: ide.lineY(29, 1) + 2, d: 1.0, shape: 'text' },
        { t: T_CLICK, x: ide.colX(V3_29.length) + 2, y: ide.lineY(29, 1) + 2, d: 0.05, click: T_CLICK, shape: 'text' },
        { t: 6.0, x: tx(PL + 8), y: ty(0, 6.05), d: 0.55, shape: 'text' },
        { t: T_FOCUS, x: tx(PL + 8), y: ty(0, 6.05), d: 0.05, click: T_FOCUS, shape: 'text' },
        { t: 9.1, x: 1250, y: 520, d: 1.0, shape: 'arrow' },
        { t: T_CLK - 0.2, x: tx(24), y: ty(R_REPORT, T_CLK) + 3, d: 1.0 },
        { t: T_CLK, x: tx(24), y: ty(R_REPORT, T_CLK) + 3, d: 0.05, click: T_CLK },
        { t: T_TOG - 0.05, x: TOG_V4.x, y: TOG_V4.y + 2, d: 1.2 },
        { t: T_TOG, x: TOG_V4.x, y: TOG_V4.y + 2, d: 0.05, click: T_TOG },
        { t: T_FLIP + 3.0, x: 1392, y: 806, d: 1.1 },
      ];

      // ---------------------------------------------------------------- camera

      const termZoom = RL.zoomFrom(300, 194, 1.3);
      const cam = new RL.Camera([
        { t: 0, r: RL.zoomFrom(286, 194, 1.45), d: 0.001 },
        { t: 5.25, r: null, d: 0.8 },
        { t: 6.35, r: termZoom, d: 1.0 },
        { t: T_SHOW - 0.1, r: null, d: 0.85 },
        { t: T_OPEN + 1.2, r: RL.zoomFrom(538, 236, 1.6), d: 1.0 },
        { t: T_FLIP + 3.3, r: null, d: 1.0 },
      ]);

      // ---------------------------------------------------------------- narration

      const endCol = r => RL.util.plain(term.rows[r].s).length;
      const caps = new RL.Captions(ov, [
        { from: 0.4, to: 5.0, kicker: 'The fix', html: 'Compare the one number in the answer with the target, instead of searching for the target inside the answer.', x: 1010, y: 150, w: 360 },
        { from: fEnd + 0.45, to: T_I + 1.5, kicker: 'Forecast', html: 'Write down what the fix should do before measuring it. The claim is hashed and dated.', x: 1000, w: 380, at: { x: tx(endCol(R_DIGEST) + 1.5), y: ty(R_DIGEST, fEnd + 1.2) } },
        { from: T0 + 0.3, to: R3.end - 0.1, kicker: 'Improve', html: '<code>improve</code> audits v4, then scores both versions on every rung a laptop can run.', x: 1000, y: 60, w: 380 },
        { from: T_DONE + 0.3, to: T_SHOW - 0.1, tone: 'g', kicker: 'Held', html: 'Every answer v4 stops paying was wrong, and the forecast held.', x: 1000, w: 380, at: { x: tx(endCol(R_HELD) + 1.5), y: ty(R_HELD, T_DONE + 1.2) } },
        { from: T_OPEN + 0.5, to: T_FLIP + 1.4, kicker: 'Compare', html: 'Each dot is one saved reply, scored by v3 and then by v4.', x: 40, y: 700, w: 520 },
        { from: T_FLIP + 3.7, to: T_FLIP + 6.9, kicker: 'Rungs', html: 'Rungs 1 to 3 ran here. 4 to 6 need a GPU.', x: 24, y: 590, w: 290 },
        { from: T_FLIP + 7.1, to: T_FLIP + 10.1, tone: 'g', kicker: 'Qualified', html: 'v4 replaces v3, and the prediction made before measuring held.', x: 24, y: 590, w: 290 },
      ]);
      const keys = new RL.Keys(ov, [
        { at: 1.6, keys: ['Shift', 'Home'], dur: 0.9 },
        { at: T_SAVE - 0.15, keys: ['Ctrl', 'S'], dur: 0.9 },
        { at: T_CLK - 0.25, keys: ['Ctrl', 'Click'], dur: 1.0 },
      ]);
      const lapses = [new RL.Lapse(ov, { from: T0 + 0.3, to: R3.end, label: 'a 43 s run, sped up', x: 40, y: 772 })];

      // ---------------------------------------------------------------- render

      function render(t) {
        ide.render(t);
        const bo = easeOut(seg(t, T_OPEN, T_OPEN + 0.55));
        op(br.el, bo);
        vis(br.el, bo > 0);
        sty(br.el, 'transform', `translateX(${((1 - bo) * 40).toFixed(1)}px)`);
        op(ide.el, 1 - 0.45 * bo);

        // dots draw in left to right, then the v3 → v4 toggle flips the paid wrong ones
        const reveal = ease(seg(t, T_OPEN + 0.35, T_OPEN + 1.25));
        sty(svg, 'clip-path', `inset(0 ${((1 - reveal) * 100).toFixed(2)}% 0 0)`);
        const want = Math.round(N_FLIP * ease(seg(t, T_FLIP, T_FLIP + 1.4)));
        while (flipped < want) flips[flipped++].classList.add('off');
        while (flipped > want) flips[--flipped].classList.remove('off');
        cls(togA, 'on', t < T_FLIP);
        cls(togB, 'on', t >= T_FLIP);
        checks.forEach((c, i) => cls(c, 'on', t >= T_CHK + i * 0.3));
        op(res, seg(t, T_CHK + 0.7, T_CHK + 1.0));
        rungs.forEach((r, i) => cls(r, 'shown', t >= T_CHK + 0.9 + Math.min(i, 3) * 0.15));
      }

      return {
        duration: T_FLIP + 10.6,
        poster: T_CHK + 1.55,
        cursor,
        cam,
        caps,
        keys,
        lapses,
        render,
      };
    },
  });
})();
