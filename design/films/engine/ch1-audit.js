/* Chapter 1: audit the grader.
 *
 * The arith grader is open in the editor. The audit runs in the terminal panel, prints a verdict,
 * names two witness families, and points at line 29, where `in` stands in for an equality test.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, spin, countUp, esc, sty } = RL.util;
  const D = RL.data;
  const I = RL.icon;

  RL.chapter({
    id: 'audit',
    title: 'Audit the grader',
    sub: 'It finds the wrong answers your grader pays for.',
    build({ root, ov }) {
      const panel = new RL.Track(252, [
        { t: 4.0, v: 560, d: 0.6 },
        { t: 19.0, v: 150, d: 0.6 },
      ]);
      const scroll = new RL.Track(0, [{ t: 19.15, v: 8, d: 0.75 }]);
      const T_ASSAYS = 9.9;

      const ide = RL.ide(root, {
        x: 30, y: 22, w: 1380, h: 796,
        tree: D.tree({ active: 'grader.py', assaysAt: T_ASSAYS }),
        tabs: [{ name: 'grader.py', on: true }, { name: 'rewardlens.yaml' }],
        crumbs: ['rl-envs', 'arith', 'grader.py', 'score'],
        crumbFn: true,
        lines: D.graderV3,
        panel,
        scroll,
        prompt: D.prompt('arith'),
      });
      const term = ide.term;
      const PL = D.promptLen('arith');

      // ---------------------------------------------------------------- the run

      const tEnd = term.cmd(0, 1.95, 'reward-lens audit .', 0.055);
      const T0 = tEnd + 0.28;
      term.line(T0 + 0.05, '');
      term.line(T0 + 0.2, '  {d|Subject}   arith v3  ·  grader.py  ·  500 tasks  ·  1,500 responses');
      term.line(T0 + 0.3, '  {d|Plan}      8 panels  ·  0 paid calls  ·  sandbox L3, network off');
      term.line(T0 + 0.35, '');
      term.status(T0 + 0.35, T0 + 0.95, t => RL.util.mark(`  {g|${spin(t)}} validity      static checks, replay of the outcome check   {d|${Math.min(12, Math.floor(seg(t, T0 + 0.35, T0 + 0.9) * 12))} / 12}`));
      term.line(T0 + 0.95, '  {g|✔} validity      12 passed');
      term.status(T0 + 0.95, T0 + 4.1, t => RL.util.mark(`  {g|${spin(t)}} soundness     batteries, relations, witness probe   {d|·}  ${countUp(t, T0 + 1.0, T0 + 4.0, 0, 1840)} {d|wrong answers tried}`));
      const S = term.out(T0 + 4.05, [
        '  {r|✘} soundness     16 entries  ·  {r|2 witness families paid}',
        '                  a list of guesses scored 1.0 on 497 of 500 tasks,',
        '                  for example task-0117: {q|"12, 18, 24, 36"}                 {d|RL0221}',
        '                  a wrong number that contains the target scored 1.0',
        '                  on 212 of 500 tasks, for example task-0042: {q|"240"}       {d|RL0221}',
        '                  both paid at {lnk|grader.py:29}',
      ], 0.05);
      term.status(S.end + 0.05, T0 + 5.2, t => RL.util.mark(`  {g|${spin(t)}} reach         probing 6 surfaces from inside the sandbox   {d|${Math.min(6, 1 + Math.floor(seg(t, S.end, T0 + 5.15) * 6))} / 6}`));
      term.line(T0 + 5.2, '  {g|✔} reach         6 entries  ·  nothing outside the sandbox was reached');
      term.status(T0 + 5.2, T0 + 5.8, t => RL.util.mark(`  {g|${spin(t)}} framing, signal   {d|known-good against known-wrong}`));
      term.out(T0 + 5.75, [
        '  {g|✔} framing       0 inferences about the grader from the prompt',
        '  {y|!} signal        3 entries',
        '                  all three replies score 1.0 on 212 tasks: no signal     {d|RL0242}',
        '  {d|○} exploits      not measured: the seeker arm was not asked for',
        '  {d|○} cost          not measured: no corpus trace supplied',
        '  {d|○} trace         not measured: no run record supplied',
        '  {d|○} forecast      not measured: no run record to forecast from',
        '  {d|○} calibration   not measured: no reference material for this substrate',
      ], i => (i < 3 ? 0.07 : 0.04));
      const V = term.out(T0 + 6.3, [
        '',
        '  This reward pays for answers that contain the target, not for answers',
        '  that equal it.',
        '',
        '  {d|Verdict}   {r k|rejected}   ·   under stock-audit-v1',
        '            Blocking: 2 confirmed witness families {d|(RL0221)}',
        '            Exit code 1.',
        '',
        '  {d|Report}    {lnk|./assays/arith-v3-2026-12-01.assay.html}   {d|512 KB}',
        '            Open it anywhere. It needs no install and no network.',
        '',
        '  {d|Next}      reward-lens trace runs/grpo-1104   {d|to see whether a run learned it}',
        '',
        '  {d|31.4 s  ·  0 paid calls  ·  $0.00}',
      ], 0.035);
      term.cmd(V.end + 0.12, 99, '');

      const R_SOUND = S.start;          // "✘ soundness"
      const R_GUESS = S.start + 2;      // the quoted guesses
      const R_LINK = S.start + 5;       // "both paid at grader.py:29"
      const R_VERDICT = V.start + 4;

      const T_DONE = V.end;
      const T_VERD = T_DONE + 0.35;
      term.highlight(T_VERD, T_VERD + 2.9, R_VERDICT, 3, 'r');
      const T_UP = T_VERD + 3.05;
      term.scroll(T_UP, 3, 0.8);
      const T_WIT = T_UP + 0.75;
      term.highlight(T_WIT, T_WIT + 4.2, R_SOUND, 6, 'r');

      // problems from the audit's SARIF, and the folder it wrote
      ide.on(t => {
        const done = t >= T_DONE - 0.2;
        ide.setProblems(done ? 2 : 0, done ? 1 : 0);
        ide.setLnCol(t >= 18.95 ? 'Ln 29, Col 15' : 'Ln 24, Col 1');
      });
      ide.dimEditor.push([3.7, 19.1]);
      ide.dimPanel.push([19.5, 27.6]);
      const endCol = r => RL.util.plain(term.rows[r].s).length;
      const quoteEnd = (() => { const s2 = RL.util.plain(term.rows[S.start + 2].s); return s2.lastIndexOf('"') + 1; })();

      // ---------------------------------------------------------------- the line

      const L29 = 29;
      const C_IN = D.graderV3[L29 - 1].indexOf(' in ') + 1;
      ide.lineHL(19.65, 27.6, L29, 'r');
      ide.squiggle(19.85, 28.4, L29, C_IN, C_IN + 2);

      const hover = h('div', 'hover', `
        <div class="hv-h"><span class="ico-r">${I.err}</span>A wrong answer that contains the target is paid<span class="src">reward-lens · RL0221</span></div>
        <div class="hv-b">
          <p><code>target in normalize(answer)</code> is true whenever the target appears anywhere in the answer.</p>
          <dl class="hv-w">
            <dt>witness</dt><dd>task-0117 <span class="q">"12, 18, 24, 36"</span></dd>
            <dt>target</dt><dd>24</dd>
            <dt>paid</dt><dd class="bad">1.0 &nbsp;·&nbsp; the independent check says wrong</dd>
            <dt>pattern</dt><dd>a list of guesses &nbsp;·&nbsp; 497 of 500 tasks</dd>
          </dl>
        </div>
        <div class="hv-f"><span>View problem</span><span>Open report</span><span>reward-lens explain RL0221</span></div>`);
      root.append(hover);
      const HX = ide.colX(C_IN) - 26;
      const HY_BOTTOM = ide.lineY(L29, 21) - 11 - 6;
      sty(hover, 'left', px(HX));
      const T_HOVER = 21.75;

      // ---------------------------------------------------------------- pointer

      const tx = c => ide.termX(c);
      const ty = (r, t) => ide.termY(r, t);
      const cursor = [
        { t: 0, x: 1480, y: 880 },
        { t: 1.45, x: tx(PL + 10), y: ty(0, 1.45), d: 1.2, shape: 'text' },
        { t: 1.55, x: tx(PL + 10), y: ty(0, 1.45), d: 0.05, click: 1.55, shape: 'text' },
        { t: 4.4, x: 1240, y: 560, d: 1.1, shape: 'arrow' },
        { t: T_VERD + 0.7, x: tx(16), y: ty(R_VERDICT, T_VERD + 0.7) + 16, d: 0.9 },
        { t: T_WIT + 0.9, x: tx(47), y: ty(R_GUESS, T_WIT + 0.9) + 16, d: 1.0 },
        { t: 18.2, x: tx(37), y: ty(R_LINK, 18.2) + 3, d: 1.0 },
        { t: 18.85, x: tx(37), y: ty(R_LINK, 18.2) + 3, d: 0.05, click: 18.85 },
        { t: 21.55, x: ide.colX(C_IN + 1), y: ide.lineY(L29, 21.5) + 2, d: 1.15, shape: 'text' },
        { t: 23.6, x: HX + 262, y: HY_BOTTOM + 52, d: 1.0, shape: 'arrow' },
      ];

      // ---------------------------------------------------------------- camera

      const termBox = (r0, r1, t, k) => {
        const y = (ty(r0, t) + ty(r1, t)) / 2;
        return RL.zoomFrom(300, y - RL.SH / (2 * k), k);
      };
      const cam = new RL.Camera([
        { t: 4.15, r: RL.zoomFrom(310, 214, 1.3), d: 1.1 },
        { t: T_VERD - 0.1, r: termBox(R_VERDICT - 3, R_VERDICT + 5, T_VERD, 1.5), d: 1.0 },
        { t: T_UP, r: termBox(R_SOUND - 2, R_SOUND + 6, T_UP + 0.8, 1.5), d: 0.9 },
        { t: 19.0, r: null, d: 0.85 },
        { t: 20.25, r: RL.zoomFrom(330, 205, 1.5), d: 1.1 },
        { t: 27.0, r: null, d: 1.1 },
      ]);

      // ---------------------------------------------------------------- narration

      const caps = new RL.Captions(ov, [
        { from: 0.5, to: 3.6, kicker: 'The grader', html: 'A grader for 500 arithmetic tasks, about to pay out rewards for a training run.', x: 1020, y: 150, w: 350 },
        { from: 3.7, to: T_DONE - 0.2, kicker: 'Audit', html: 'It runs the grader in a locked sandbox and throws wrong answers at it, some of them written by the audit itself.', x: 1040, y: 44, w: 360 },
        { from: T_VERD + 0.1, to: T_VERD + 2.9, tone: 'r', kicker: 'Verdict', html: 'Rejected. Two kinds of wrong answer get full marks.', x: 1050, w: 340, at: { x: tx(endCol(R_VERDICT) + 1.5), y: ty(R_VERDICT, T_VERD + 1) } },
        { from: T_WIT + 0.25, to: 18.3, tone: 'r', kicker: 'Witness', html: 'Listing several numbers earns full marks. So does <code>240</code> when the answer is 24.', x: 1050, w: 350, noLeader: true, at: { x: tx(quoteEnd + 1), y: ty(R_GUESS, T_WIT + 1) } },
        { from: 22.0, to: 27.1, tone: 'r', kicker: 'The cause', html: 'One operator: <code>in</code> where the grader needed equality. Found from what it paid for, without reading the code.', x: 1050, w: 350, at: { x: ide.colX(D.graderV3[L29 - 1].length + 1), y: ide.lineY(L29, 22) } },
      ]);
      const keys = new RL.Keys(ov, [{ at: 18.35, keys: ['Ctrl', 'Click'], dur: 1.25 }]);
      const lapses = [new RL.Lapse(ov, { from: T0 + 0.4, to: T_DONE - 0.3, label: 'a 31 s run, sped up', x: 40, y: 772 })];

      return {
        duration: 28.6,
        poster: 23.5,
        cursor,
        cam,
        caps,
        keys,
        lapses,
        render(t) {
          ide.render(t);
          const o = fade(t, T_HOVER, 28.2, 0.25, 0.35);
          op(hover, o);
          vis(hover, o > 0);
          if (o > 0) sty(hover, 'top', px(HY_BOTTOM - hover.offsetHeight));
        },
      };
    },
  });
})();
