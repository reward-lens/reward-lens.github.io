/* reward-lens demo player, v2: the screens every chapter is built from.
 *
 * An IDE, a browser and the reward-lens workbench shell. Geometry is set here in JavaScript, not
 * left to CSS, so the pointer, highlights and camera can be aimed at an exact line or cell.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, sty, htm, cls, op, vis, esc, fade, seg, ease, hlPy, hlJson, hlYaml } = RL.util;

  // ------------------------------------------------------------------ icons

  const S = (d, w = 24, extra = '') => `<svg viewBox="0 0 ${w} ${w}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
  const I = {
    files: S('<path d="M8.5 3.5h6l4 4v10h-10z"/><path d="M14.5 3.5v4h4"/><path d="M5.5 7v13.5h10"/>'),
    search: S('<circle cx="10.5" cy="10.5" r="5.5"/><path d="M14.8 14.8 19.5 19.5"/>'),
    scm: S('<circle cx="7" cy="5.5" r="2"/><circle cx="7" cy="18.5" r="2"/><circle cx="17" cy="8" r="2"/><path d="M7 7.5v9M17 10c0 4.5-7 3.5-9.4 7"/>'),
    run: S('<path d="M7.5 5.5v13l10-6.5z"/><path d="M4 9.5h2M4 14.5h2"/>'),
    ext: S('<path d="M4.5 9.5h5v5h-5zM9.5 9.5h5v5h-5zM4.5 14.5h5v5h-5zM14 4.5h5v5h-5z"/>'),
    beaker: S('<path d="M9.5 3.5h5M10.5 3.5v5.5L5.4 18.2a1.6 1.6 0 0 0 1.4 2.3h10.4a1.6 1.6 0 0 0 1.4-2.3L13.5 9V3.5"/><path d="M7.6 14.5h8.8"/>'),
    account: S('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>'),
    gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>'),
    chevR: S('<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>', 24),
    chevD: S('<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>', 24),
    plus: S('<path d="M12 5v14M5 12h14"/>'),
    split: S('<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M12 5v14"/>'),
    trash: S('<path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7"/>'),
    dots: S('<circle cx="6" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="18" cy="12" r=".9" fill="currentColor"/>'),
    close: S('<path d="m7 7 10 10M17 7 7 17"/>'),
    up: S('<path d="m6.5 14.5 5.5-5.5 5.5 5.5"/>'),
    branch: S('<circle cx="7" cy="6" r="1.8"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="7.5" r="1.8"/><path d="M7 7.8v8.4M17 9.3c0 4-6 3.4-8.6 7"/>'),
    sync: S('<path d="M5 12a7 7 0 0 1 12-4.9L19 9M19 4.5V9h-4.5M19 12a7 7 0 0 1-12 4.9L5 15M5 19.5V15h4.5"/>'),
    err: S('<circle cx="12" cy="12" r="7.5"/><path d="m9.4 9.4 5.2 5.2M14.6 9.4l-5.2 5.2"/>'),
    warn: S('<path d="M12 4.5 20 19H4z"/><path d="M12 10v4M12 16.4v.2"/>'),
    bell: S('<path d="M7 16.5V11a5 5 0 0 1 10 0v5.5l1.5 1.5h-13zM10.5 20.5h3"/>'),
    remote: S('<path d="m4 9 4 3-4 3M20 9l-4 3 4 3"/>'),
    layout1: S('<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M9 5v14"/>'),
    layout2: S('<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 14h16"/>'),
    layout3: S('<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M15 5v14"/>'),
    back: S('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    fwd: S('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    reload: S('<path d="M19 12a7 7 0 1 1-2.1-5M19 4.5V9h-4.5"/>'),
    lock: S('<rect x="6" y="10.5" width="12" height="9" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
    star: S('<path d="m12 4.5 2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 16.4l-4.6 2.4.9-5.2-3.8-3.6 5.2-.7z"/>'),
    sparkle: S('<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M7 7l2 2M15 15l2 2M7 17l2-2M15 9l2-2"/>'),
    send: S('<path d="M4.5 12 19.5 5l-4 14-4.2-5.6z"/><path d="m11.3 13.4 8.2-8.4"/>'),
    attach: S('<path d="M16.5 8.5 9.6 15.4a2 2 0 0 1-2.8-2.8l7.4-7.4a3.6 3.6 0 0 1 5.1 5.1l-7.6 7.6a5.2 5.2 0 0 1-7.3-7.3l6.7-6.7"/>'),
    tool: S('<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4.5 16.5l3 3 4.7-4.7a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
    check: S('<path d="m5.5 12.5 4 4 9-9"/>'),
    x: S('<path d="m7 7 10 10M17 7 7 17"/>'),
    file: S('<path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4"/>'),
    shield: S('<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6z"/>'),
    clock: S('<circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 2"/>'),
    globe: S('<circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5c2.2 2 3.3 4.5 3.3 7.5s-1.1 5.5-3.3 7.5c-2.2-2-3.3-4.5-3.3-7.5S9.8 6.5 12 4.5z"/>'),
    key: S('<circle cx="8.5" cy="12" r="3.5"/><path d="M12 12h8M17 12v3M19.5 12v2"/>'),
    folder: S('<path d="M3.5 6.5h6l2 2h9v10h-17z"/>'),
    code: S('<path d="m9 7-5 5 5 5M15 7l5 5-5 5"/>'),
    flask: S('<path d="M9.5 3.5h5M10.5 3.5v6l-5.5 9.5h14l-5.5-9.5v-6"/>'),
    pr: S('<circle cx="6.5" cy="6" r="2"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/><path d="M6.5 8v8M17.5 16V9.5a2.5 2.5 0 0 0-2.5-2.5h-4M12.5 4.5 10 7l2.5 2.5"/>'),
    dot: S('<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>'),
  };
  RL.icon = I;

  /** The reward-lens mark: aperture bracket, origin, the written ray up and the realised ray down. */
  RL.markSVG = (size = 22) => `<svg class="rl-mark" viewBox="2.2 6.7 26.6 18.6" width="${size * 1.43}" height="${size}" aria-hidden="true"><g fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8.5 L4 8.5 L4 23.5 L7 23.5" stroke="#e2e7e5"/><path d="M8.8 16 L27 10.5" stroke="#7cc1e9"/><path d="M8.8 16 L27 21.5" stroke="#ed7761"/><circle cx="8.8" cy="16" r="2.1" fill="#e2e7e5" stroke="none"/></g></svg>`;

  // ------------------------------------------------------------------ file glyphs

  const GLYPH = {
    py: '<span class="fi py">py</span>',
    json: '<span class="fi js">{ }</span>',
    jsonl: '<span class="fi js">{ }</span>',
    yaml: '<span class="fi ym">!</span>',
    yml: '<span class="fi ym">!</span>',
    md: '<span class="fi md">M↓</span>',
    toml: '<span class="fi tm">⚙</span>',
    html: '<span class="fi ht">&lt;&gt;</span>',
    lock: '<span class="fi lk">≡</span>',
    txt: '<span class="fi tx">≡</span>',
    sarif: '<span class="fi js">{ }</span>',
  };
  const glyph = name => GLYPH[(name.split('.').pop() || '').toLowerCase()] || '<span class="fi tx">≡</span>';
  RL.glyph = glyph;

  // ------------------------------------------------------------------ window

  function win(root, o) {
    const e = h('div', 'win ' + (o.cls || ''), null, { left: px(o.x), top: px(o.y), width: px(o.w), height: px(o.h) });
    root.append(e);
    return e;
  }
  RL.win = win;

  // ------------------------------------------------------------------ IDE

  const G = {
    title: 38, status: 24, act: 48, tabs: 35, crumbs: 26,
    lh: 22, cw: 8.4, gutter: 76, minimap: 74,
    panelHead: 34, tlh: 20, tcw: 8.1, tpad: 18,
  };
  RL.IDE_G = G;

  /**
   * A code editor window. o:
   *   x, y, w, h        frame on the screen
   *   side              explorer width (0 hides it)
   *   aux               right panel width (0: none); ide.aux is its element
   *   tree              [{ name, d, dir, open, git, on, at }]: explorer rows; `at` reveals a row later
   *   tabs              [{ name, on, dirty }]
   *   crumbs            ['rl-envs', 'arith', 'grader.py', 'score']
   *   lang, lines       the open file; line numbers start at 1
   *   scroll            Track of the first visible line (0-based, fractional)
   *   panel             Track of the bottom panel's height in px
   *   prompt            terminal prompt HTML
   *   problems          { at, n } list for the PROBLEMS badge
   *   status            { ln, col, branch, py }
   */
  function ide(root, o) {
    const side = o.side == null ? 250 : o.side;
    const aux = o.aux || 0;
    const W = o.w - 2;
    const H = o.h - 2;
    const bodyH = H - G.title - G.status;
    const mainX = G.act + side;
    const mainW = W - mainX - aux;
    const e = win(root, { x: o.x, y: o.y, w: o.w, h: o.h, cls: 'ide' });

    // title bar
    const title = h('div', 'ide-title', `
      <span class="dots"><i></i><i></i><i></i></span>
      <span class="nav">${I.back}${I.fwd}</span>
      <span class="cmdc">${I.search}<span>${esc(o.workspace || 'rl-envs')}</span></span>
      <span class="lay">${I.layout1}${I.layout2}${I.layout3}</span>`, { height: px(G.title) });
    e.append(title);

    // activity bar
    const act = h('div', 'ide-act', `
      <span class="on">${I.files}</span><span>${I.search}</span>
      <span class="scm">${I.scm}<b class="badge">${o.scmBadge || 2}</b></span>
      <span>${I.run}</span><span>${I.ext}</span><span>${I.beaker}</span>
      <span class="sp"></span><span>${I.account}</span><span>${I.gear}</span>`,
      { top: px(G.title), height: px(bodyH), width: px(G.act) });
    e.append(act);

    // explorer
    let treeRows = [];
    if (side) {
      const sb = h('div', 'ide-side', null, { left: px(G.act), top: px(G.title), width: px(side), height: px(bodyH) });
      sb.innerHTML = `<div class="sh">Explorer<span class="sh-ic">${I.dots}</span></div><div class="sw">${I.chevD}<span>${esc((o.workspace || 'rl-envs').toUpperCase())}</span></div>`;
      const tree = h('div', 'tree');
      for (const r of o.tree || []) {
        const ic = r.dir ? `<span class="tw">${r.open ? I.chevD : I.chevR}</span>` : `<span class="tw"></span>${glyph(r.name)}`;
        const row = h('div', 'tr' + (r.on ? ' on' : '') + (r.dir ? ' dir' : ''),
          `${ic}<span class="nm">${esc(r.name)}</span>${r.git ? `<span class="git g-${r.git.toLowerCase()}">${r.git}</span>` : ''}`,
          { '--d': r.d || 0 });
        tree.append(row);
        r.e = row;
        treeRows.push(r);
      }
      sb.append(tree);
      sb.append(h('div', 'sfoot', `<div class="sw">${I.chevR}<span>OUTLINE</span></div><div class="sw">${I.chevR}<span>TIMELINE</span></div>`));
      e.append(sb);
    }

    // editor
    const main = h('div', 'ide-main', null, { left: px(mainX), top: px(G.title), width: px(mainW), height: px(bodyH) });
    e.append(main);
    const ed = h('div', 'ide-ed', null, { left: 0, top: 0, width: px(mainW) });
    main.append(ed);
    const tabsEl = h('div', 'ed-tabs', null, { height: px(G.tabs) });
    const tabs = (o.tabs || []).map(tb => {
      const te = h('div', 'ed-tab' + (tb.on ? ' on' : ''), `${glyph(tb.name)}<span class="nm">${esc(tb.name)}</span><span class="x">${I.close}</span><span class="dirty"></span>`);
      tabsEl.append(te);
      tb.e = te;
      return tb;
    });
    tabsEl.append(h('div', 'ed-tabs-rest', `<span>${I.split}</span><span>${I.dots}</span>`));
    ed.append(tabsEl);
    const crumbs = h('div', 'crumbs', (o.crumbs || []).map((c, i, a) => {
      const last = i === a.length - 1;
      const g = c.endsWith('.py') || c.endsWith('.json') || c.endsWith('.yaml') ? glyph(c) : last && o.crumbFn ? '<span class="fi fn">ƒ</span>' : '';
      return `${g}<span>${esc(c)}</span>${last ? '' : `<i>${I.chevR}</i>`}`;
    }).join(''), { height: px(G.crumbs) });
    ed.append(crumbs);

    const codeW = mainW - G.minimap;
    const code = h('div', 'code', null, { top: px(G.tabs + G.crumbs), width: px(codeW) });
    const scroller = h('div', 'code-scroll');
    const lhLayer = h('div', 'code-hls');
    const linesEl = h('div', 'code-files');
    const deco = h('div', 'code-deco');
    scroller.append(lhLayer, linesEl, deco);
    code.append(scroller);
    ed.append(code);

    // one block of lines per open file; showFile() picks the one on screen
    const fileList = o.files || [{ name: (o.tabs && o.tabs[0] && o.tabs[0].name) || 'file', lang: o.lang, lines: o.lines || [] }];
    const mm = h('div', 'minimap', null, { left: px(codeW), top: px(G.tabs + G.crumbs), width: px(G.minimap) });
    const files = {};
    for (const f of fileList) {
      const hl = f.lang === 'json' ? hlJson : f.lang === 'yaml' ? hlYaml : f.lang === 'text' ? esc : hlPy;
      const el = h('div', 'code-lines');
      const lines = f.lines.map((s2, i) => {
        const row = h('div', 'ln', `<span class="no">${i + 1}</span><span class="gg"></span><span class="tx"></span>`);
        const tx = row.querySelector('.tx');
        tx.innerHTML = hl(s2);
        el.append(row);
        return { n: i + 1, s: s2, row, tx, no: row.querySelector('.no'), gg: row.querySelector('.gg'), fn: null };
      });
      // minimap: one thin bar per word, coloured like the token it stands for
      const mmIn = h('div', 'mm-in');
      f.lines.forEach((s2, i) => {
        const lead = s2.length - s2.trimStart().length;
        let x = lead * 1.25;
        let hh = '';
        for (const w of s2.trim().split(/(\s+)/)) {
          if (!w.trim()) { x += w.length * 1.25; continue; }
          const c = /^#/.test(w) ? 'm-com' : /^["'f{]/.test(w) ? 'm-str' : /^(def|return|if|for|in|import|from|not|else|elif|and|or|with|try|except)$/.test(w) ? 'm-kw' : /^[A-Z_]{3,}/.test(w) ? 'm-const' : /\(/.test(w) ? 'm-fn' : 'm-tx';
          hh += `<i class="${c}" style="left:${x.toFixed(1)}px;width:${(Math.min(w.length, 60) * 1.25).toFixed(1)}px"></i>`;
          x += w.length * 1.25;
        }
        mmIn.append(h('div', 'mm-ln', hh, { top: px(i * 3.4) }));
      });
      mm.append(mmIn);
      files[f.name] = { name: f.name, el, lines, mmIn };
      linesEl.append(el);
    }
    let curFile = fileList[0].name;
    const lines = files[curFile].lines;
    const mmView = h('div', 'mm-view');
    mm.append(mmView);
    ed.append(mm);

    // bottom panel
    const sash = h('div', 'ide-sash');
    const panel = h('div', 'ide-panel', null, { width: px(mainW) });
    const ptabs = o.panelTabs || ['Problems', 'Output', 'Debug console', 'Terminal', 'Ports'];
    const active = o.panelActive || 'Terminal';
    const ph = h('div', 'ph', `${ptabs.map(p => `<span class="pt${p === active ? ' on' : ''}" data-p="${esc(p)}">${esc(p)}${p === 'Problems' ? '<b class="pc"></b>' : ''}</span>`).join('')}
      <span class="ph-r"><span class="sh">${I.code}<span>${esc(o.shell || 'zsh')}</span></span>${I.plus}${I.split}${I.trash}${I.dots}${I.up}${I.close}</span>`, { height: px(G.panelHead) });
    const pbody = h('div', 'pbody', null, { padding: `6px ${G.tpad}px 0` });
    panel.append(ph, pbody);
    main.append(sash, panel);
    const pc = ph.querySelector('.pc');

    const panelTrack = o.panel || new RL.Track(240, []);
    const maxRows = Math.floor((bodyH - 120 - G.panelHead - 6) / G.tlh);
    const term = new RL.Term(pbody, { lh: G.tlh, rows: maxRows, prompt: o.prompt || '' });
    term.rowsAt(t => Math.max(1, Math.floor((panelTrack.at(t) - G.panelHead - 10) / G.tlh)));

    // status bar
    const st = h('div', 'ide-status', `
      <span class="rem">${I.remote}</span>
      <span class="si">${I.branch}<span>${esc(o.branch || 'main')}</span><span class="br-dirty">*</span></span>
      <span class="si">${I.sync}</span>
      <span class="si probs">${I.err}<span class="ne">0</span>${I.warn}<span class="nw">0</span></span>
      <span class="st-sp"></span>
      <span class="si lncol">Ln 1, Col 1</span>
      <span class="si">Spaces: 4</span><span class="si">UTF-8</span><span class="si">LF</span>
      <span class="si">{ } ${esc(o.langName || 'Python')}</span>
      <span class="si">${esc(o.py || '3.12.7 (.venv)')}</span>
      <span class="si">${I.bell}</span>`, { top: px(H - G.status), height: px(G.status) });
    e.append(st);
    const lncol = st.querySelector('.lncol');
    const ne = st.querySelector('.ne');
    const nw = st.querySelector('.nw');
    const brDirty = st.querySelector('.br-dirty');

    let auxEl = null;
    if (aux) {
      auxEl = h('div', 'ide-aux', null, { left: px(mainX + mainW), top: px(G.title), width: px(aux), height: px(bodyH) });
      e.append(auxEl);
    }

    // screen geometry
    const x0 = o.x + 1;
    const y0 = o.y + 1;
    const scroll = o.scroll || new RL.Track(0, []);
    const self = {
      el: e, main, ed, code, lines, files, term, tabs, tree: treeRows, aux: auxEl, deco, lhLayer, scroller,
      G, x0, y0, mainX: x0 + mainX, mainW, codeW, bodyH,
      textX: x0 + mainX + G.gutter,
      codeTop: y0 + G.title + G.tabs + G.crumbs,
      panelTrack, scroll,
      lineHLs: [], squigs: [], timed: [],
      /** centre of line n (1-based) on the screen at t */
      lineY(n, t) { return this.codeTop + (n - 1 - scroll.at(t)) * G.lh + G.lh / 2; },
      colX(c) { return this.textX + c * G.cw; },
      panelTop(t) { return y0 + G.title + bodyH - panelTrack.at(t); },
      termX(c) { return x0 + mainX + G.tpad + c * G.tcw; },
      termY(row, t) { return this.panelTop(t) + G.panelHead + 6 + term.rowY(row, t); },
      treeY(i) { return y0 + G.title + 60 + i * 24 + 12; },
      treeX(d) { return x0 + G.act + 34 + d * 12; },
      /** A background band on line n between from and to. tone: r y g b. */
      lineHL(from, to, n, tone) {
        const el = h('div', 'lhl ' + tone, null, { top: px((n - 1) * G.lh) });
        lhLayer.append(el);
        this.lineHLs.push({ from, to, n, el });
      },
      /** A wavy underline under columns [c0, c1) of line n, drawn in from `from`. */
      squiggle(from, to, n, c0, c1, tone = 'r') {
        const el = h('div', 'squig ' + tone, null, { top: px((n - 1) * G.lh + 17), left: px(G.gutter + c0 * G.cw), width: px((c1 - c0) * G.cw) });
        deco.append(el);
        this.squigs.push({ from, to, el });
      },
      /** Anything else that is a pure function of t. */
      on(fn) { this.timed.push(fn); },
      /** Windows of time when the editor or the panel steps back, so the eye goes to the other. */
      dimEditor: [],
      dimPanel: [],
      render(t) {
        const dimE = this.dimEditor.reduce((m, [a, b]) => Math.max(m, fade(t, a, b, 0.45, 0.45)), 0);
        const dimP = this.dimPanel.reduce((m, [a, b]) => Math.max(m, fade(t, a, b, 0.45, 0.45)), 0);
        sty(ed, 'opacity', dimE ? (1 - 0.62 * dimE).toFixed(3) : '');
        sty(panel, 'opacity', dimP ? (1 - 0.62 * dimP).toFixed(3) : '');
        const ph2 = panelTrack.at(t);
        const edH = bodyH - ph2;
        sty(ed, 'height', px(edH.toFixed(1)));
        sty(code, 'height', px((edH - G.tabs - G.crumbs).toFixed(1)));
        sty(sash, 'top', px((edH - 1).toFixed(1)));
        sty(panel, 'top', px(edH.toFixed(1)));
        sty(panel, 'height', px(ph2.toFixed(1)));
        const sc = scroll.at(t);
        sty(scroller, 'transform', `translateY(${(-sc * G.lh).toFixed(2)}px)`);
        // minimap viewport
        const visL = (edH - G.tabs - G.crumbs) / G.lh;
        sty(mmView, 'top', px((sc * 3.4).toFixed(1)));
        sty(mmView, 'height', px((visL * 3.4).toFixed(1)));
        // line highlights, and a dim on the rest so the eye lands on the line
        let amt = 0;
        let act2 = null;
        for (const x of this.lineHLs) {
          const v = fade(t, x.from, x.to, 0.3, 0.3);
          op(x.el, v);
          if (v > amt) { amt = v; act2 = x; }
        }
        for (const f in files) {
          sty(files[f].el, 'display', f === curFile ? '' : 'none');
          sty(files[f].mmIn, 'display', f === curFile ? '' : 'none');
        }
        for (const l of files[curFile].lines) {
          if (l.fn) htm(l.tx, l.fn(t));
          sty(l.row, 'opacity', act2 && l.n !== act2.n ? String((1 - 0.5 * amt).toFixed(3)) : '');
        }
        for (const s of this.squigs) op(s.el, fade(t, s.from, s.to, 0.35, 0.3));
        for (const r of treeRows) if (r.at != null) {
          sty(r.e, 'display', t >= r.at ? '' : 'none');
          cls(r.e, 'fresh', t >= r.at && t < r.at + 1.6);
        }
        for (const fn of this.timed) fn(t);
        term.render(t);
      },
      /** status bar setters */
      setLnCol(s) { htm(lncol, esc(s)); },
      showFile(name) { if (files[name]) curFile = name; },
      file(name) { return files[name]; },
      setProblems(e2, w) { htm(ne, String(e2)); htm(nw, String(w)); htm(pc, e2 + w ? String(e2 + w) : ''); cls(pc, 'on', e2 + w > 0); },
      setDirty(on) { cls(brDirty, 'on', on); },
      panelTab(name) { ph.querySelectorAll('.pt').forEach(p => cls(p, 'on', p.dataset.p === name)); },
    };
    self.setProblems(0, 0);
    return self;
  }
  RL.ide = ide;

  // ------------------------------------------------------------------ browser

  /** A browser window. Returns { el, view, url, viewTop }. view is the page area, positioned. */
  function browser(root, o) {
    const e = win(root, { x: o.x, y: o.y, w: o.w, h: o.h, cls: 'browser' });
    e.innerHTML = `
      <div class="br-tabs">
        <span class="dots"><i></i><i></i><i></i></span>
        ${(o.tabs || []).map(tb => `<div class="br-tab${tb.on ? ' on' : ''}"><span class="fav">${tb.fav || ''}</span><span class="tt">${esc(tb.title)}</span><span class="x">${I.close}</span></div>`).join('')}
        <span class="br-new">${I.plus}</span>
      </div>
      <div class="br-bar"><span class="nav">${I.back}${I.fwd}${I.reload}</span>
        <div class="br-url"><span class="lk">${o.secure ? I.lock : I.globe}</span><span class="u">${o.url}</span></div>
        <span class="nav">${I.star}${I.dots}</span></div>`;
    const view = h('div', 'br-view', null, { top: '80px' });
    e.append(view);
    return { el: e, view, url: e.querySelector('.br-url .u'), viewX: o.x + 1, viewY: o.y + 1 + 80, w: o.w - 2, h: o.h - 82 };
  }
  RL.browser = browser;

  // ------------------------------------------------------------------ workbench shell

  /**
   * The reward-lens workbench (`reward-lens open --workbench`): header, panel nav, main area.
   * o: { subject, record, verdict: 'qualified'|'rejected'|'unresolved', nav: [[label, glyph]], active }
   */
  function workbench(view, o) {
    const e = h('div', 'wb');
    const vtone = { rejected: 'r', unresolved: 'y', qualified: 'g' }[o.verdict] || 'y';
    e.innerHTML = `
      <div class="wb-head">
        <span class="wb-brand">${RL.markSVG(17)}<b>reward-lens</b><span>workbench</span></span>
        <span class="wb-sub">${o.subject}</span>
        <span class="wb-sp"></span>
        <span class="wb-rec">${I.file}<span>${esc(o.record)}</span></span>
        <span class="wb-verdict ${vtone}"><i></i>${esc(o.verdict)}</span>
      </div>
      <div class="wb-nav">
        ${o.nav.map(([label, g, n]) => `<div class="wn${label === o.active ? ' on' : ''}" data-n="${esc(label)}"><span class="g ${g}">${{ ok: '✔', bad: '✘', warn: '!', off: '○', none: '' }[g] || ''}</span><span>${esc(label)}</span>${n ? `<b>${esc(n)}</b>` : ''}</div>`).join('')}
        <div class="wn-sp"></div>
        <div class="wn foot"><span class="g">${I.file}</span><span>Record</span></div>
        <div class="wn foot"><span class="g">${I.shield}</span><span>Export</span></div>
      </div>
      <div class="wb-main"></div>`;
    view.append(e);
    if (o.compact) {
      e.querySelector('.wb-nav').style.display = 'none';
      e.querySelector('.wb-main').style.left = '0';
    }
    const navEls = [...e.querySelectorAll('.wn[data-n]')];
    return {
      el: e,
      main: e.querySelector('.wb-main'),
      select(name) { navEls.forEach(n => cls(n, 'on', n.dataset.n === name)); },
      nav: navEls,
    };
  }
  RL.workbench = workbench;
})();
