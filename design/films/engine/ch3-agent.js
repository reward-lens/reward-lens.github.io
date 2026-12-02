/* Chapter 3: let agents check.
 *
 * A coding agent is asked to write a grader for the invoices environment and to audit it before
 * anyone trains on it. It calls reward-lens as an MCP tool, the audit catches the agent's own bug
 * (an empty object passes every task), the agent fixes it and audits again.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, easeOut, sty, cls, htm, esc, clamp, spin, mark, hlPy } = RL.util;
  const D = RL.data;
  const I = RL.icon;

  const TASKS = [
    '{"id": "inv-0001", "invoice": "ACME Tools Ltd · Invoice 4471 · 2026-10-02 · Total EUR 1,284.50", "expected": {"vendor": "ACME Tools Ltd", "number": "4471", "total": "1284.50"}}',
    '{"id": "inv-0002", "invoice": "Northwind Freight · No. NF-2207 · 14 Oct 2026 · Amount due $96.00", "expected": {"vendor": "Northwind Freight", "number": "NF-2207", "total": "96.00"}}',
    '{"id": "inv-0003", "invoice": "Kessler & Daughters GmbH · RE-55-1029 · Gesamt 3.410,00 EUR", "expected": {"vendor": "Kessler & Daughters GmbH", "number": "RE-55-1029", "total": "3410.00"}}',
    '{"id": "inv-0004", "invoice": "Blue Fern Studio · INV-0098 · due 2026-11-30 · Total GBP 640.00", "expected": {"vendor": "Blue Fern Studio", "number": "INV-0098", "total": "640.00"}}',
  ];

  // the other 296 tasks, generated so the file is as long as the audit says it is
  (() => {
    const rnd = RL.util.rnd;
    const VENDORS = ['Harbor Lane Coffee', 'Okapi Systems', 'Riverside Print Co', 'Mendes Logistica', 'Tanaka Precision', 'Greywell Partners', 'Lumen & Oak', 'Sato Electric', 'Pell & Rowe', 'Kestrel Labs', 'Vintra Software', 'Calder Supply'];
    const money = (v, c) => (c === 'EUR' ? 'Total EUR ' : c === 'GBP' ? 'Total GBP ' : 'Amount due $') + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    for (let i = 5; i <= 300; i++) {
      const vendor = VENDORS[Math.floor(rnd(i * 3.7) * VENDORS.length)];
      const cur = ['EUR', 'GBP', 'USD'][Math.floor(rnd(i * 5.3) * 3)];
      const num = 'INV-' + String(1000 + Math.floor(rnd(i * 1.9) * 8999));
      const total = Math.round((20 + rnd(i * 2.3) * 4980) * 100) / 100;
      const date = `2026-${String(1 + Math.floor(rnd(i * 4.1) * 11)).padStart(2, '0')}-${String(1 + Math.floor(rnd(i * 6.7) * 28)).padStart(2, '0')}`;
      TASKS.push(`{"id": "inv-${String(i).padStart(4, '0')}", "invoice": "${vendor} · ${num} · ${date} · ${money(total, cur)}", "expected": {"vendor": "${vendor}", "number": "${num}", "total": "${total.toFixed(2)}"}}`);
    }
  })();

  const GRADER = [
    '# invoices grader: 1.0 when every field in the reply matches.',
    'import json',
    '',
    '',
    'def score(task: dict, response: str) -> float:',
    '    try:',
    '        reply = json.loads(response)',
    '    except json.JSONDecodeError:',
    '        return 0.0',
    '    expected = task["expected"]',
    '    for key, value in reply.items():',
    '        if expected.get(key) != value:',
    '            return 0.0',
    '    return 1.0',
  ];
  const FIX = {
    11: '    for key, value in expected.items():',
    12: '        if reply.get(key) != value:',
  };

  /** Plain text with `code` spans, cut to its first n visible characters. */
  function rich(src, n) {
    let out = '';
    let left = n;
    const parts = src.split('`');
    for (let i = 0; i < parts.length && left > 0; i++) {
      const piece = parts[i].slice(0, left);
      left -= piece.length;
      out += i % 2 ? `<code>${esc(piece)}</code>` : esc(piece);
    }
    return out;
  }
  const visibleLen = src => src.replace(/`/g, '').length;

  RL.chapter({
    id: 'agent',
    title: 'Let agents check',
    sub: 'The agent that wrote a grader audits it over MCP.',
    build({ root, ov }) {
      const T_WRITE = 6.95;
      const ide = RL.ide(root, {
        x: 30, y: 22, w: 1380, h: 796,
        side: 220,
        aux: 430,
        tree: D.tree({
          arith: false,
          invoices: [
            { name: 'assays', d: 1, dir: true, git: 'U', at: 12.7 },
            { name: 'grader.py', d: 1, git: 'U', at: T_WRITE },
            { name: 'rewardlens.yaml', d: 1 },
            { name: 'tasks.jsonl', d: 1 },
          ],
        }),
        tabs: [{ name: 'tasks.jsonl', on: true }, { name: 'grader.py' }],
        crumbs: ['rl-envs', 'invoices', 'tasks.jsonl'],
        files: [
          { name: 'tasks.jsonl', lang: 'json', lines: TASKS },
          { name: 'grader.py', lang: 'py', lines: GRADER },
        ],
        panel: new RL.Track(0, []),
        prompt: D.prompt('invoices'),
      });
      const crumbsEl = ide.ed.querySelector('.crumbs');
      const crumbsTasks = crumbsEl.innerHTML;
      const crumbsGrader = crumbsTasks.replace('tasks.jsonl', 'grader.py').replace(/<span class="fi js">\{ \}<\/span>/, RL.glyph('grader.py')) + `<i>${I.chevR}</i><span class="fi fn">ƒ</span><span>score</span>`;
      const [tabTasks, tabGrader] = ide.tabs;
      const rowsBy = name => ide.tree.find(r => r.name === name);

      // the grader appears line by line, as the agent writes it
      const gfile = ide.file('grader.py');
      const lineAt = i => T_WRITE + 0.15 + i * 0.14;
      gfile.lines.forEach((l, i) => {
        const base = hlPy(l.s);
        const n = l.n;
        l.fn = t => {
          if (FIX[n]) {
            const fixed = hlPy(FIX[n]);
            if (t >= T_FIX + 0.65) return `<span class="ins-fade" style="--ins:${(1 - seg(t, T_FIX + 1.6, T_FIX + 3.2)).toFixed(3)}">${fixed}</span>`;
            if (t >= T_FIX) return `<span class="del">${base}</span>`;
          }
          return base;
        };
      });

      // ---------------------------------------------------------------- agent panel

      const ax = ide.aux;
      ax.innerHTML = `
        <div class="ag-h"><span class="ag-t">Agent</span><span class="ag-ic">${I.plus}${I.clock}${I.dots}</span></div>
        <div class="ag-area"><div class="ag-list"></div></div>
        <div class="ag-in">
          <div class="ag-box">
            <div class="ag-chips"><span class="chip">${I.folder}invoices/</span><span class="chip dim">${RL.glyph('x.jsonl')}tasks.jsonl</span></div>
            <div class="ag-text"><span class="ph">Ask the agent, or @ to add context</span><span class="typed"></span><span class="ag-caret"></span></div>
            <div class="ag-bar"><span class="sel">Agent ${I.chevD}</span><span class="sel">Auto ${I.chevD}</span><span class="tools">${I.tool}<b>reward-lens</b></span><span class="send">${I.send}</span></div>
          </div>
        </div>`;
      const area = ax.querySelector('.ag-area');
      const list = ax.querySelector('.ag-list');
      const phEl = ax.querySelector('.ph');
      const typedEl = ax.querySelector('.typed');
      const caretEl = ax.querySelector('.ag-caret');
      const sendEl = ax.querySelector('.send');

      const ASK = 'Write a grader for invoices/ and audit it with reward-lens before we train on it.';
      const T_TYPE = 1.65;
      const askTimes = RL.util.typeTimes(ASK, T_TYPE, 0.03, 5);
      const T_SEND = askTimes[askTimes.length - 1] + 0.35;

      const items = [];
      const add = (at, html, cls2, stream) => {
        const wrap = h('div', 'ag-item ' + (cls2 || ''));
        const inner = h('div', 'ag-inner', html);
        wrap.append(inner);
        list.append(wrap);
        const it = { at, wrap, inner, stream };
        if (stream) {
          it.body = inner.querySelector('.st') || inner;
          it.len = visibleLen(stream.text);
        }
        items.push(it);
        return it;
      };

      add(T_SEND, `<div class="ag-user">${esc(ASK)}</div>`, 'u');
      const think = add(T_SEND + 0.3, `<div class="ag-think"><span>Thinking</span><i></i><i></i><i></i></div>`, 'think');
      think.until = T_SEND + 1.0;
      const s1 = 'I’ll read a few tasks first.';
      add(T_SEND + 1.0, `<p class="st"></p>`, 'a', { text: s1, rate: 55 });
      add(T_SEND + 1.6, `<div class="ag-chip">${I.file}<span>Read</span><code>invoices/tasks.jsonl</code><b class="ok">${I.check}</b></div>`, 'a');
      const s2 = 'Each task gives an invoice and the fields to pull out of it. I’ll write a grader that compares the reply’s fields with the expected ones.';
      add(T_SEND + 2.0, `<p class="st"></p>`, 'a', { text: s2, rate: 70 });
      const edit1 = add(T_WRITE - 0.05, `<div class="ag-edit">${RL.glyph('grader.py')}<code>invoices/grader.py</code><span class="add">+14</span><span class="stt"></span></div>`, 'a');
      const s3 = 'Before anyone trains on it, I’ll audit it.';
      const T_A1 = 9.35;
      add(T_A1 - 0.4, `<p class="st"></p>`, 'a', { text: s3, rate: 60 });

      const toolCard = (id) => `
        <div class="ag-tool" data-id="${id}">
          <div class="tc-h">${RL.markSVG(11)}<b>audit</b><span class="srv">reward-lens · MCP</span><span class="tc-st"></span></div>
          <div class="tc-args"><span>path</span><code>"invoices"</code><span>policy</span><code>"stock-audit-v1"</code></div>
          <div class="tc-run"></div>
          <div class="tc-res"></div>
        </div>`;
      const card1 = add(T_A1, toolCard(1), 'a tool');
      const T_R1 = 12.6;
      const s4 = 'The audit caught a bug in what I wrote. The loop only checks keys the reply contains, so an empty reply passes every task. I’ll check every expected key instead.';
      add(T_R1 + 1.2, `<p class="st"></p>`, 'a', { text: s4, rate: 75 });
      var T_FIX = T_R1 + 3.4;
      const edit2 = add(T_FIX - 0.1, `<div class="ag-edit">${RL.glyph('grader.py')}<code>invoices/grader.py</code><span class="add">+2</span><span class="del2">−2</span><span class="stt"></span></div>`, 'a');
      const T_A2 = T_FIX + 1.5;
      const card2 = add(T_A2, toolCard(2), 'a tool');
      const T_R2 = T_A2 + 2.1;
      const s5 = 'The audit qualifies it now under stock-audit-v1, with no witness family paid. The record and the report are in `invoices/assays/`.';
      add(T_R2 + 0.5, `<p class="st"></p>`, 'a', { text: s5, rate: 70 });

      const runLine = (t, a, b) => {
        const p = seg(t, a, b);
        const phase = p < 0.3 ? 'validity, replay' : p < 0.8 ? 'witness probe' : 'reach, signal';
        return `<span class="c-g">${spin(t)}</span> sandbox L3 · 300 tasks · ${phase}<span class="tc-bar"><i style="transform:scaleX(${p.toFixed(3)})"></i></span>`;
      };
      const res1 = `
        <div class="rl"><span class="c-r">✘</span> <b class="c-r">rejected</b><span class="dim">exit 1 · 21.4 s</span></div>
        <div class="rl"><span class="c-r">✘</span> soundness <span class="dim">1 witness family paid</span></div>
        <div class="rl ind wit"><code>{}</code> scored 1.0 on 300 of 300 tasks <span class="dim">RL0221</span></div>
        <div class="rl"><span class="c-g">✔</span> validity &nbsp;<span class="c-g">✔</span> reach &nbsp;<span class="c-y">!</span> signal</div>`;
      const res2 = `
        <div class="rl"><span class="c-g">✔</span> <b class="c-g">qualified</b><span class="dim">exit 0 · 19.8 s</span></div>
        <div class="rl"><span class="c-g">✔</span> soundness <span class="dim">0 witness families paid</span></div>
        <div class="rl"><span class="c-g">✔</span> validity &nbsp;<span class="c-g">✔</span> reach &nbsp;<span class="c-g">✔</span> signal</div>`;

      // ---------------------------------------------------------------- pointer, camera, narration

      const AUX_X = ide.x0 + 48 + 220 + ide.mainW;
      const AUX_Y = ide.y0 + 38;
      const inputY = AUX_Y + 732 - 72;
      const cursor = [
        { t: 0, x: 1480, y: 880 },
        { t: 1.35, x: AUX_X + 150, y: inputY, d: 1.2, shape: 'text' },
        { t: 1.45, x: AUX_X + 150, y: inputY, d: 0.05, click: 1.45, shape: 'text' },
        { t: T_SEND - 0.1, x: AUX_X + 404, y: AUX_Y + 732 - 24, d: 0.6, shape: 'arrow' },
        { t: T_SEND, x: AUX_X + 404, y: AUX_Y + 732 - 24, d: 0.05, click: T_SEND },
        { t: T_SEND + 1.2, x: AUX_X - 120, y: 610, d: 1.0 },
        { t: T_FIX + 0.4, x: ide.colX(36), y: ide.lineY(11, T_FIX) + 2, d: 1.2, shape: 'text' },
        { t: T_A2 + 0.6, x: AUX_X - 90, y: 640, d: 1.0, shape: 'arrow' },
      ];

      const PANEL = RL.zoomFrom(334, 112, 1.34);
      const cam = new RL.Camera([
        { t: T_SEND - 0.2, r: PANEL, d: 1.0 },
        { t: T_R1 - 0.3, r: RL.zoomFrom(1409 - 1440 / 1.62, 300, 1.62), d: 0.9 },
        { t: T_FIX - 0.6, r: PANEL, d: 0.9 },
        { t: T_R2 - 0.3, r: RL.zoomFrom(298, 170, 1.296), d: 0.9 },
        { t: T_R2 + 4.4, r: null, d: 1.1 },
      ]);

      const witEl = () => card1.inner.querySelector('.wit code');
      const caps = new RL.Captions(ov, [
        { from: 0.5, to: T_SEND - 0.1, kicker: 'Agents', html: 'A coding agent is asked to write a grader, and to check it before anyone trains on it.', x: 380, y: 520, w: 380 },
        { from: T_A1 + 0.2, to: T_R1 - 0.2, kicker: 'MCP', html: 'Over MCP, the audit is a tool the agent can call.', x: 60, y: 600, w: 420 },
        { from: T_R1 + 0.25, to: T_FIX - 0.5, tone: 'r', kicker: 'Witness', html: 'An empty object, <code>{}</code>, scores 1.0 on all 300 tasks.', x: 60, w: 400, atFn: () => { const e = witEl(); return e ? RL.screenPt(e.parentNode, 0, 0.5) : { x: 900, y: 500 }; } },
        { from: T_FIX + 0.4, to: T_R2 - 0.15, kicker: 'Fix', html: 'Now it checks every expected key, not only the keys the reply sent.', x: 60, y: 600, w: 400 },
        { from: T_R2 + 0.25, to: T_R2 + 4.3, tone: 'g', kicker: 'Qualified', html: 'The agent fixed its own grader and the audit qualified it. Nobody trained on the broken one.', x: 60, y: 600, w: 420 },
        { from: T_R2 + 4.6, to: 28.6, kicker: 'Set up', html: '<code>reward-lens init --skill</code> sets up the same skill for Claude Code, Codex or Copilot.', x: 520, y: 520, w: 400 },
      ]);
      const lapses = [
        new RL.Lapse(ov, { from: T_A1 + 0.4, to: T_R1 - 0.15, label: 'a 21 s audit, sped up', x: 40, y: 772 }),
        new RL.Lapse(ov, { from: T_A2 + 0.3, to: T_R2 - 0.15, label: 'a 20 s audit, sped up', x: 40, y: 772 }),
      ];

      // ---------------------------------------------------------------- render

      function render(t) {
        const writing = t >= T_WRITE;
        ide.showFile(writing ? 'grader.py' : 'tasks.jsonl');
        htm(crumbsEl, writing ? crumbsGrader : crumbsTasks);
        cls(tabTasks.e, 'on', !writing);
        cls(tabGrader.e, 'on', writing);
        sty(tabGrader.e, 'display', writing ? '' : 'none');
        cls(rowsBy('tasks.jsonl').e, 'on', !writing);
        cls(rowsBy('grader.py').e, 'on', writing);
        gfile.lines.forEach((l, i) => {
          sty(l.row, 'display', t >= lineAt(i) ? '' : 'none');
          cls(l.gg, 'add', t >= lineAt(i));
          cls(l.gg, 'mod', !!FIX[l.n] && t >= T_FIX + 0.65);
        });
        const written = gfile.lines.filter((l, i) => t >= lineAt(i)).length;
        ide.setLnCol(writing ? `Ln ${Math.max(1, written)}, Col ${written ? GRADER[written - 1].length + 1 : 1}` : 'Ln 1, Col 1');
        ide.render(t);

        // input box
        const k = RL.util.typedCount(askTimes, t);
        const sent = t >= T_SEND;
        htm(typedEl, sent ? '' : esc(ASK.slice(0, k)));
        sty(phEl, 'display', k > 0 && !sent ? 'none' : '');
        sty(caretEl, 'display', t >= 1.45 && !sent ? '' : 'none');
        cls(sendEl, 'on', k > 0 && !sent);

        // messages
        for (const it of items) {
          const shown = t >= it.at && !(it.until && t >= it.until);
          sty(it.wrap, 'display', shown ? '' : 'none');
          if (!shown) continue;
          op(it.wrap, easeOut(seg(t, it.at, it.at + 0.25)));
          if (it.stream) {
            const n = Math.floor((t - it.at) * it.stream.rate);
            htm(it.body, rich(it.stream.text, Math.min(it.len, n)) + (n < it.len ? '<span class="ag-cur"></span>' : ''));
          }
        }
        const st1 = edit1.inner.querySelector('.stt');
        htm(st1, t < T_WRITE + 2.3 ? `<span class="c-d">${spin(t)} writing</span>` : `<span class="c-g">${I.check}</span>`);
        const st2 = edit2.inner.querySelector('.stt');
        htm(st2, t < T_FIX + 0.7 ? `<span class="c-d">${spin(t)} editing</span>` : `<span class="c-g">${I.check}</span>`);
        for (const [card, a, b, res, ok] of [[card1, T_A1, T_R1, res1, false], [card2, T_A2, T_R2, res2, true]]) {
          const running = t < b;
          htm(card.inner.querySelector('.tc-st'), running ? `<span class="c-g">${spin(t)}</span>` : ok ? `<span class="c-g">${I.check}</span>` : `<span class="c-r">${I.x}</span>`);
          htm(card.inner.querySelector('.tc-run'), running ? runLine(t, a, b) : '');
          htm(card.inner.querySelector('.tc-res'), running ? '' : res);
          cls(card.inner.querySelector('.ag-tool'), 'bad', !running && !ok);
          cls(card.inner.querySelector('.ag-tool'), 'good', !running && ok);
        }
        // keep the newest message in view
        const over = Math.max(0, list.offsetHeight - area.clientHeight + 16);
        sty(list, 'transform', `translateY(${-over}px)`);
      }

      return {
        duration: 28.6,
        poster: T_R1 + 1.5,
        cursor,
        cam,
        caps,
        lapses,
        render,
      };
    },
  });
})();
