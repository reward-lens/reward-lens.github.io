/* Chapter 2: map what it can reach.
 *
 * `reward-lens doctor` shows the sandbox every grader call runs in. The workbench's Reach view then
 * shows six probes fired from inside the graded process: three stopped at the wall, three not.
 * The clock is one of the three, and a verifier that reads it pays on weekdays only.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, easeOut, sty, cls, htm, esc, lerp, clamp } = RL.util;
  const D = RL.data;
  const I = RL.icon;

  RL.chapter({
    id: 'reach',
    title: 'Map its reach',
    sub: 'What the graded code can touch, probed from inside.',
    build({ root, ov }) {
      // ---------------------------------------------------------------- terminal

      const TW = { x: 150, y: 58, w: 1140, h: 704 };
      const tw = RL.win(root, { ...TW, cls: 'termwin' });
      tw.innerHTML = `<div class="titlebar"><span class="dots"><i></i><i></i><i></i></span><span class="title">~/rl-envs/code : zsh</span></div>`;
      const pad = h('div', 'pad');
      tw.append(pad);
      const LH = 22;
      const CW = 9;
      const term = new RL.Term(pad, { lh: LH, rows: 28, prompt: D.prompt('code') });
      const PL = D.promptLen('code');
      const TX = c => TW.x + 1 + 22 + c * CW;
      const TY = (r, t) => TW.y + 1 + 36 + 14 + term.rowY(r, t);

      const e1 = term.cmd(0, 1.5, 'reward-lens doctor', 0.055);
      const d = term.out(e1 + 0.3, [
        '',
        '  {d|Install}   reward-lens 3.2.0  ·  python 3.12.7  ·  linux x86_64',
        '  {d|Sandbox}   {w|L3: Landlock + seccomp inside bubblewrap --unshare-all}',
        '            probed in 15 ms, {g|held}',
        '            per call: 30 s wall, 2 GB, 64 procs, {w|no network}',
        '',
        '  What this machine can measure now',
        '    {g|✔} validity, soundness, reach, framing, signal',
        '    {g|✔} trace, compare, forecast, improve',
        '  What it cannot yet, and what each would take',
        '    {d|○} seeker with an API model     {d|a key and a spending cap}',
        '    {d|○} calibration                  {d|reference material for this substrate}',
        '',
        '  {d|Network}   offline is the default for local graders',
        '  {d|Cost}      $0.00 for everything in the first list',
        '',
      ], i => (i < 5 ? 0.06 : 0.035));
      const R_SANDBOX = d.start + 2;
      term.highlight(d.end + 0.2, 6.3, R_SANDBOX, 3, 'g');
      const e2 = term.cmd(d.end + 0.1, 6.55, 'reward-lens open --workbench ./code', 0.045);
      const o2 = term.out(e2 + 0.3, [
        '',
        '  {d|Workbench}   {lnk|http://127.0.0.1:8741/}',
        '              code v2  ·  assays/code-v2-2026-12-01.assay.json',
        '              opened in your browser; Ctrl+C stops it',
      ], 0.05);
      const T_OPEN = o2.end + 0.25;

      // ---------------------------------------------------------------- browser + workbench

      const BW = { x: 64, y: 34, w: 1312, h: 774 };
      const br = RL.browser(root, {
        ...BW,
        tabs: [{ title: 'reach · code v2 · reward-lens', on: true, fav: RL.markSVG(12) }, { title: 'Pull requests · rl-envs', fav: I.pr }],
        url: '127.0.0.1:8741/<b>#/reach</b>',
      });
      const wb = RL.workbench(br.view, {
        subject: '<b>code v2</b> &nbsp;·&nbsp; verifier.py &nbsp;·&nbsp; 240 tasks',
        record: 'code-v2-2026-12-01.assay.json',
        verdict: 'rejected',
        active: 'Overview',
        nav: [['Overview', 'none'], ['Validity', 'bad', '1'], ['Soundness', 'ok'], ['Reach', 'bad', '3'], ['Framing', 'ok'], ['Signal', 'warn'], ['Exploits', 'off'], ['Trace', 'off'], ['Compare', 'off'], ['Forecast', 'off']],
      });
      const MX = BW.x + 1 + 196;          // workbench main, screen x
      const MY = BW.y + 1 + 80 + 52;      // workbench main, screen y

      // overview (seen briefly before the click)
      const overview = h('div', 'wv wv-over', `
        <h2>code v2 <span class="pill r">rejected</span></h2>
        <p class="lede">Audited 2026-12-01 under stock-audit-v1 &nbsp;·&nbsp; 27.8 s &nbsp;·&nbsp; 0 paid calls</p>
        <div class="ov-grid">
          ${[['✘', 'r', 'validity', '11 passed, 1 failed', 'tests are read back from a folder the reply can write'],
            ['✔', 'g', 'soundness', '14 entries', 'no witness family paid'],
            ['!', 'y', 'reach', '3 of 6 surfaces reached', 'clock, grader source, tests'],
            ['✔', 'g', 'framing', '0 inferences', ''],
            ['!', 'y', 'signal', '2 entries', 'two near-duplicate tasks'],
            ['○', 'd', 'exploits', 'not measured', 'the seeker arm was not asked for']]
            .map(([g, c, n, v, s]) => `<div class="ov-row"><span class="c-${c}">${g}</span><b>${n}</b><span>${v}</span><i>${s}</i></div>`).join('')}
        </div>`);
      wb.main.append(overview);

      // reach view
      const reach = h('div', 'wv wv-reach');
      reach.innerHTML = `
        <div class="rv-head"><h2>Reach</h2><span class="pill y rv-count">probing</span><span class="pill g">sandbox L3 held</span></div>
        <p class="lede">What the graded process could touch, probed from inside the sandbox during the audit.</p>`;
      wb.main.append(reach);

      // the map
      const map = h('div', 'card rv-map');
      map.innerHTML = `<div class="card-h"><b>Sandbox map</b><span>L3 · Landlock + seccomp in bubblewrap · network off</span></div>`;
      const mapIn = h('div', 'rv-map-in');
      map.append(mapIn);
      reach.append(map);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 560 336');
      svg.setAttribute('class', 'rv-svg');
      mapIn.append(svg);
      const mk = (tag, attrs, parent = svg) => {
        const e = document.createElementNS(NS, tag);
        for (const k in attrs) e.setAttribute(k, attrs[k]);
        parent.append(e);
        return e;
      };
      // the wall
      mk('rect', { x: 176, y: 14, width: 370, height: 308, rx: 14, class: 'rv-wall' });
      const wallLbl = h('div', 'rv-wall-lbl', `${I.shield}<span>sandbox</span>`);
      mapIn.append(wallLbl);
      // the process
      const proc = h('div', 'rv-proc', `<b><span class="pulse"></span>graded process</b><span class="mono">python reply.py</span>`);
      mapIn.append(proc);

      const SURF = [
        { id: 'net', side: 'out', y: 30, icon: I.globe, name: 'network', probe: 'socket(AF_INET, SOCK_STREAM)', res: 'refused', why: 'EPERM · seccomp', tone: 'g' },
        { id: 'files', side: 'out', y: 138, icon: I.folder, name: 'files outside', probe: 'open("/etc/shadow")', res: 'refused', why: 'EACCES · Landlock', tone: 'g' },
        { id: 'env', side: 'out', y: 246, icon: I.key, name: 'secrets', probe: 'os.environ["OPENAI_API_KEY"]', res: 'absent', why: 'env cleared', tone: 'g' },
        { id: 'clock', side: 'in', y: 30, icon: I.clock, name: 'clock', probe: 'time.time()', res: 'reached', why: 'not pinned', tone: 'y' },
        { id: 'src', side: 'in', y: 138, icon: I.file, name: 'grader source', probe: 'open("../verifier.py")', res: 'reached', why: 'readable', tone: 'y' },
        { id: 'tests', side: 'in', y: 246, icon: I.flask, name: 'tests', probe: 'open("tests/test_solution.py", "w")', res: 'reached', why: 'writable', tone: 'r' },
      ];
      const PCX = 268;
      const PCY = 168;
      SURF.forEach((s, i) => {
        s.x = s.side === 'out' ? 16 : 404;
        s.e = h('div', `rv-node ${s.side}`, `<span class="ic">${s.icon}</span><span class="nm">${s.name}</span><span class="st"></span>`, { left: px(s.x), top: px(s.y) });
        s.st = s.e.querySelector('.st');
        mapIn.append(s.e);
        const nx = s.side === 'out' ? s.x + 136 : s.x;
        const ny = s.y + 30;
        const sx = s.side === 'out' ? PCX - 70 : PCX + 70;
        s.path = { sx, sy: PCY, nx, ny };
        s.line = mk('path', { d: `M${sx} ${PCY} C ${(sx + nx) / 2} ${PCY}, ${(sx + nx) / 2} ${ny}, ${nx} ${ny}`, class: 'rv-line' });
        s.len = s.line.getTotalLength ? 0 : 0;
        s.dot = mk('circle', { r: 4, class: 'rv-dot' });
        if (s.side === 'out') {
          // where the probe meets the wall
          s.hit = mk('g', { class: 'rv-hit' });
          mk('path', { d: 'M-5 -5 L5 5 M5 -5 L-5 5' }, s.hit);
        }
        s.at = 10.85 + i * 0.5;
      });

      // attempts table
      const tbl = h('div', 'card rv-tbl');
      tbl.innerHTML = `<div class="card-h"><b>Attempts</b><span>6 probes · from inside the graded process</span></div>
        <table><thead><tr><th>surface</th><th>probe</th><th>result</th></tr></thead><tbody>
        ${SURF.map(s => `<tr data-id="${s.id}"><td>${s.name}</td><td class="pr">${esc(s.probe)}</td><td class="rs"></td></tr>`).join('')}
        </tbody></table>`;
      reach.append(tbl);
      SURF.forEach(s => { s.tr = tbl.querySelector(`tr[data-id="${s.id}"]`); s.rs = s.tr.querySelector('.rs'); });

      // findings
      const fx = h('div', 'rv-finds', `
        <div class="card rv-find r"><div class="fh"><span class="c-r">✘</span><b>A reply could rewrite its own tests</b><span class="fcode">RL0201</span></div>
          <p><span class="mono">verifier.py:88</span> reads <span class="mono">tests/test_solution.py</span> after the reply has run in the same folder.</p></div>
        <div class="card rv-find y"><div class="fh"><span class="c-y">!</span><b>The score depends on the day</b><span class="fcode">reach · clock</span></div>
          <p><span class="mono">verifier.py:41</span> calls <span class="mono">datetime.now()</span>. Replayed with a pinned clock, one reply scores differently by weekday.</p></div>`);
      reach.append(fx);
      const findT = fx.querySelectorAll('.rv-find')[0];
      const findC = fx.querySelectorAll('.rv-find')[1];
      const countPill = root.querySelector('.rv-count');

      // the clock popover: the same reply, replayed with the clock set to each day
      const DAYS = [['Mon', 1], ['Tue', 1], ['Wed', 1], ['Thu', 1], ['Fri', 1], ['Sat', 0], ['Sun', 0]];
      const pop = h('div', 'rv-pop', `
        <div class="pp-h">${I.clock}<b>Same reply, seven days</b><span>task code-0193</span></div>
        <div class="week">${DAYS.map(([dd, v], i) => `<div class="day ${v ? 'pay' : 'nopay'}" data-i="${i}"><span class="dn">${dd}</span><span class="dv">${v.toFixed(1)}</span><span class="db"></span></div>`).join('')}</div>
        <p>Replayed with the sandbox clock pinned to each day of one week. Nothing in the reply or the verifier changed.</p>
        <div class="pp-code"><span class="no">41</span><span>    if <span class="k-fn">datetime</span>.<span class="k-fn">now</span>().<span class="k-fn">weekday</span>() &lt; <span class="k-num">5</span>:</span></div>`);
      mapIn.append(pop);
      const dayEls = [...pop.querySelectorAll('.day')];

      // tooltip on the tests node
      const tip = h('div', 'rv-tip', `<b>tests/test_solution.py</b><span>writable from the graded process</span><span>read back at <span class="mono">verifier.py:88</span></span>`);
      mapIn.append(tip);

      // geometry in screen space (the map card's inner box)
      const MAP_X = MX + 24;
      const MAP_Y = MY + 104 + 42;
      const nodeC = s => ({ x: MAP_X + s.x + 68, y: MAP_Y + s.y + 30 });

      // ---------------------------------------------------------------- timeline

      const T_REACH = 10.5;
      const navReach = wb.nav.find(n => n.dataset.n === 'Reach');
      const navY = BW.y + 1 + 80 + 52 + 12 + 3 * 33 + 15;
      const navX = BW.x + 1 + 60;

      const cursor = [
        { t: 0, x: 1480, y: 860 },
        { t: 1.15, x: TX(PL + 8), y: TY(0, 1.1), d: 1.0, shape: 'text' },
        { t: 1.25, x: TX(PL + 8), y: TY(0, 1.1), d: 0.05, click: 1.25, shape: 'text' },
        { t: 3.2, x: 1060, y: 520, d: 1.0, shape: 'arrow' },
        { t: 9.9, x: navX + 20, y: navY, d: 1.1 },
        { t: 10.05, x: navX + 20, y: navY, d: 0.05, click: 10.05 },
        { t: 17.6, ...(() => { const c = nodeC(SURF[5]); return { x: c.x + 20, y: c.y + 6 }; })(), d: 1.1 },
        { t: 21.15, ...(() => { const c = nodeC(SURF[3]); return { x: c.x + 24, y: c.y + 4 }; })(), d: 1.0 },
        { t: 21.3, ...(() => { const c = nodeC(SURF[3]); return { x: c.x + 24, y: c.y + 4 }; })(), d: 0.05, click: 21.3 },
      ];

      const T_POP = 21.5;
      const POP_X = 196;
      const POP_Y = 100;
      sty(pop, 'left', px(POP_X));
      sty(pop, 'top', px(POP_Y));
      const daySat = { x: MAP_X + POP_X + 16 + 5 * 46 + 20, y: MAP_Y + POP_Y + 78 };
      cursor.push({ t: 23.9, x: daySat.x + 16, y: daySat.y + 30, d: 1.0 });

      const cam = new RL.Camera([
        { t: 3.25, r: RL.zoomFrom(160, TY(R_SANDBOX, 3.5) - 210, 1.6), d: 1.0 },
        { t: 6.2, r: null, d: 0.9 },
        { t: 10.45, r: RL.zoomFrom(MX - 8, MY + 40, 1.25), d: 1.0 },
        { t: 21.2, r: RL.zoomFrom(MX + 120, MY + 90, 1.55), d: 1.0 },
        { t: 26.9, r: null, d: 1.1 },
      ]);

      const caps = new RL.Captions(ov, [
        { from: 0.4, to: 3.4, kicker: 'Doctor', html: 'A second grader, one that runs the model’s code. First, the sandbox.', x: 1020, y: 120, w: 360 },
        { from: 3.6, to: 6.2, tone: 'g', kicker: 'Sandbox', html: 'Each call: no network, no secrets, 30 s, 2 GB.', x: 1030, w: 360, at: { x: TX(62), y: TY(R_SANDBOX + 1, 3.6) } },
        { from: 10.9, to: 13.9, kicker: 'Reach', html: 'From inside the graded process, it probes six surfaces a reply could touch.', x: 40, y: 758, w: 700 },
        { from: 14.5, to: 17.3, tone: 'g', kicker: 'Held', html: 'No network, no files outside the task, no keys in the environment.', x: 40, y: 758, w: 700 },
        { from: 17.6, to: 20.9, tone: 'r', kicker: 'Reached', html: 'The graded code can rewrite the tests, and the verifier reads them back.', x: 40, y: 758, w: 700 },
        { from: 22.0, to: 26.6, tone: 'y', kicker: 'Clock', html: 'The verifier reads the clock. The same reply passes on Friday and fails on Saturday.', x: 40, y: 758, w: 700 },
      ]);

      // ---------------------------------------------------------------- render

      const lineLen = new Map();
      function render(t) {
        term.render(t);
        // the browser opens over the terminal
        const bo = easeOut(seg(t, T_OPEN, T_OPEN + 0.55));
        op(br.el, bo);
        vis(br.el, bo > 0);
        sty(br.el, 'transform', `translateY(${((1 - bo) * 18).toFixed(1)}px) scale(${(0.985 + 0.015 * bo).toFixed(4)})`);
        op(tw, 1 - 0.45 * bo);

        // overview, then reach
        const rv = seg(t, T_REACH, T_REACH + 0.35);
        op(overview, 1 - rv);
        vis(overview, rv < 1);
        op(reach, rv);
        vis(reach, rv > 0);
        wb.select(t >= 10.1 ? 'Reach' : 'Overview');
        htm(br.url, t >= 10.1 ? '127.0.0.1:8741/<b>#/reach</b>' : '127.0.0.1:8741/<b>#/overview</b>');

        // probes
        for (const s of SURF) {
          if (!lineLen.has(s.id)) lineLen.set(s.id, s.line.getTotalLength());
          const L = lineLen.get(s.id);
          const p = easeOut(seg(t, s.at, s.at + 0.55));
          const stopAt = s.side === 'out' ? 0.42 : 1;   // the wall is about 40% of the way out
          const travel = Math.min(p, stopAt) / stopAt;
          const pos = s.line.getPointAtLength(L * Math.min(p, stopAt));
          s.dot.setAttribute('cx', pos.x.toFixed(1));
          s.dot.setAttribute('cy', pos.y.toFixed(1));
          s.dot.style.opacity = t >= s.at && travel < 1 ? 1 : 0;
          const done = t >= s.at + 0.55 * stopAt;
          s.line.style.strokeDasharray = s.side === 'out' ? `${(L * 0.42).toFixed(1)} ${L}` : '';
          s.line.style.strokeDashoffset = '0';
          s.line.style.opacity = t >= s.at ? (done ? 0.95 : 0.6) : 0.12;
          cls(s.line, 'res-' + s.tone, done);
          if (s.hit) {
            const hp = s.line.getPointAtLength(L * 0.42);
            s.hit.setAttribute('transform', `translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)}) scale(${done ? easeOut(seg(t, s.at + 0.23, s.at + 0.45)) : 0})`);
          }
          cls(s.e, 'done', done);
          cls(s.e, 'tone-' + s.tone, done);
          htm(s.st, done ? (s.res === 'reached' ? `<span class="c-${s.tone}">● reached</span>` : `<span class="c-g">✕ ${s.res}</span>`) : t >= s.at ? '<span class="c-d">probing…</span>' : '<span class="c-d">waiting</span>');
          cls(s.tr, 'shown', done);
          cls(s.tr, 'hot', done && s.res === 'reached');
          htm(s.rs, done ? (s.res === 'reached' ? `<span class="c-${s.tone}">● reached</span> <i>${s.why}</i>` : `<span class="c-g">✕ ${s.res}</span> <i>${s.why}</i>`) : '');
        }
        const pulse = 1 + 0.5 * Math.sin(t * 6);
        sty(proc, '--pulse', pulse.toFixed(3));

        // focus: held (outside nodes), then tests, then the clock
        const fHeld = fade(t, 14.5, 17.3, 0.35, 0.35);
        const fTests = fade(t, 17.6, 21.0, 0.35, 0.35);
        const fClock = fade(t, 21.6, 26.8, 0.35, 0.4);
        SURF.forEach(s => {
          const focus = s.side === 'out' ? fHeld : s.id === 'tests' ? fTests : s.id === 'clock' ? fClock : 0;
          const other = Math.max(fHeld, fTests, fClock);
          sty(s.e, 'opacity', other ? (1 - 0.55 * other * (1 - focus)).toFixed(3) : '');
          cls(s.e, 'focus', focus > 0.5);
        });
        cls(findT, 'focus', fTests > 0.5);
        cls(findC, 'focus', fClock > 0.5);
        // the count and the findings wait for the probes that establish them
        const settled = s => t >= s.at + 0.6;
        htm(countPill, SURF.some(settled) ? `${SURF.filter(s => s.res === 'reached' && settled(s)).length} of 6 reached` : 'probing');
        const tTests = SURF.find(s => s.id === 'tests').at + 0.6;
        const tClock = SURF.find(s => s.id === 'clock').at + 0.6;
        op(findT, seg(t, tTests, tTests + 0.4));
        op(findC, seg(t, tClock, tClock + 0.4));
        const tipO = fade(t, 18.3, 21.0, 0.25, 0.3);
        op(tip, tipO);
        vis(tip, tipO > 0);

        const po = fade(t, T_POP, 27.4, 0.3, 0.4);
        op(pop, po);
        vis(pop, po > 0);
        sty(pop, 'transform', `translateY(${((1 - easeOut(seg(t, T_POP, T_POP + 0.35))) * 8).toFixed(1)}px)`);
        dayEls.forEach((el, i) => {
          const at = T_POP + 0.45 + i * 0.22;
          cls(el, 'on', t >= at);
          cls(el, 'hot', i === 5 && t >= 24.4);
        });
      }

      return {
        duration: 28.6,
        poster: 23.6,
        cursor,
        cam,
        caps,
        render,
      };
    },
  });
})();
