/* Chapter 6: gate it in CI.
 *
 * The fix goes up as a pull request. The reward-lens action audits it as a required check, its
 * SARIF closes the two code scanning alerts, and the run keeps a record and a signed bundle.
 * The chapter, and the film, end on the line the project is built around.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { h, px, op, vis, fade, seg, ease, easeOut, sty, cls, htm, esc, spin, hlPy } = RL.util;
  const D = RL.data;
  const I = RL.icon;

  const DIFF = [
    [25, 25, ' ', D.graderV3[24]],
    [26, 26, ' ', D.graderV3[25]],
    [27, 27, ' ', D.graderV3[26]],
    [28, 28, ' ', D.graderV3[27]],
    [29, null, '-', D.graderV3[28]],
    [null, 29, '+', D.graderV4[28]],
    [null, 30, '+', D.graderV4[29]],
    [30, 31, ' ', D.graderV3[29]],
    [31, 32, ' ', D.graderV3[30]],
  ];
  const STEPS = ['Set up reward-lens 3.2.0', 'Audit arith in the sandbox', 'Export SARIF', 'Annotate and decide', 'Export signed bundle'];
  const OK = '<span class="ok">✔</span>';

  RL.chapter({
    id: 'ci',
    title: 'Gate it in CI',
    sub: 'No grader merges until its audit passes.',
    build({ root, ov }) {
      const BW = { x: 30, y: 22, w: 1380, h: 796 };
      const br = RL.browser(root, {
        ...BW,
        secure: true,
        tabs: [{ title: 'Compare the one number in the arith grader · Pull Request #214', on: true, fav: '<span class="gh-fav"></span>' }],
        url: 'github.com/your-org/rl-envs/pull/214/<b>files</b>',
      });
      const page = h('div', 'gh', `
        <div class="gh-top"><span class="gh-logo"></span><span class="gh-repo">your-org <i>/</i> <b>rl-envs</b></span><span class="gh-pub">Public</span><span class="gh-sp"></span><span class="gh-btn">Watch <b>4</b></span><span class="gh-btn">Star <b>37</b></span></div>
        <div class="gh-nav"><span>Code</span><span>Issues <b>3</b></span><span class="pr">Pull requests <b>2</b></span><span class="act">Actions</span><span class="sec">Security <b class="al">2</b></span><span>Insights</span></div>
        <div class="gh-pr">
          <div class="gh-title">
            <h1>Compare the one number in the arith grader <span>#214</span></h1>
            <div class="gh-sub"><span class="gh-open">Open</span><b>sam-k</b> wants to merge 1 commit into <code>main</code> from <code>arith-v4</code></div>
          </div>
          <div class="gh-tabs"><span class="t-conv">Conversation <b>1</b></span><span class="t-com">Commits <b>1</b></span><span class="t-chk">Checks <b>2</b></span><span class="t-files">Files changed <b>1</b></span><em class="gh-diffstat"><i class="a">+2</i> <i class="d">−1</i></em></div>
        </div>
        <div class="gh-run">
          <div class="gh-title"><h1>arith: compare the one number in the answer <span>#87</span></h1>
            <div class="gh-sub"><span class="gh-ok">${OK} Success</span>reward-lens CI · triggered by pull request <b>#214</b> · 1m 52s</div></div>
        </div>
        <div class="gh-body files">
          <div class="gh-file">
            <div class="gh-fh"><span class="fold">${I.chevD || '▾'}</span><code>arith/grader.py</code><span class="gh-diffstat"><i class="a">+2</i> <i class="d">−1</i></span><span class="gh-sp"></span><span class="gh-viewed">Viewed</span></div>
            <div class="gh-hunk">@@ -25,7 +25,8 @@ def score(task: dict, response: str) -&gt; float:</div>
            ${DIFF.map(([a, b, s, code]) => `<div class="gh-dl ${s === '+' ? 'add' : s === '-' ? 'del' : ''}"><span class="no">${a || ''}</span><span class="no">${b || ''}</span><span class="sg">${s.trim()}</span><span class="cd">${hlPy(code)}</span></div>`).join('')}
          </div>
        </div>
        <div class="gh-body conv">
          <div class="gh-desc"><div class="gh-ch"><b>sam-k</b> commented</div><p><code>score</code> compared the target with a substring of the answer, so a list of guesses was paid (RL0221). v4 compares the one number in the answer. <code>reward-lens improve</code> qualified it on rungs 1 to 3 and the forecast fc-7f3a91 held.</p></div>
          <div class="gh-commit"><span class="dot"></span><code>a3f9c21</code><span>arith: compare the one number in the answer</span></div>
          <div class="gh-checks">
            <div class="gh-ckh"><span class="big"></span><div><b class="ckt"></b><span class="cks"></span></div></div>
            <div class="gh-ck r1"><span class="st"></span><b>reward-lens CI / audit</b><span class="ev">(pull_request)</span><span class="msg"></span><span class="gh-sp"></span><span class="req">Required</span><span class="det">Details</span></div>
            <div class="gh-ck r2"><span class="st"></span><b>Code scanning results / reward-lens</b><span class="msg"></span><span class="gh-sp"></span><span class="det">Details</span></div>
            <div class="gh-merge"><span class="mbtn">Merge pull request</span><span class="mtx"></span></div>
          </div>
          <div class="gh-side">
            <div><h4>Reviewers</h4><p>No reviews yet</p></div>
            <div><h4>Labels</h4><p><span class="lbl">reward</span><span class="lbl b">arith</span></p></div>
            <div><h4>Code scanning</h4><p>RL0221 at grader.py:29 <b>2</b></p></div>
          </div>
        </div>
        <div class="gh-body run">
          <div class="gh-jobs"><div class="on">Summary</div><h5>Jobs</h5><div>${OK} audit</div><h5>Run details</h5><div>Usage</div><div>Workflow file</div></div>
          <div class="gh-sum">
            <div class="gh-box"><div class="gh-sh">audit summary</div>
            <div class="gh-sb">
              <h3>${RL.markSVG(16)} reward-lens audit <span class="pill g">qualified</span></h3>
              <dl class="gh-kv">
                <dt>Subject</dt><dd>arith · grader.py v4 · 500 tasks · 1,500 responses</dd>
                <dt>Policy</dt><dd>stock-audit-v1 · <code>policies/stock-audit-v1.json</code></dd>
              </dl>
              <div class="gh-pan">
                <span>${OK}<b>validity</b>12 passed</span>
                <span>${OK}<b>soundness</b>0 witness families paid</span>
                <span>${OK}<b>reach</b>nothing outside the sandbox</span>
                <span>${OK}<b>framing</b>0 inferences from the prompt</span>
                <span>${OK}<b>signal</b>right and wrong separate on 500 tasks</span>
              </div>
              <dl class="gh-kv">
                <dt>Record</dt><dd><code>assays/reward-lens-ci.assay.json</code></dd>
                <dt>SARIF</dt><dd><code>artifacts/reward-lens-ci.sarif</code> · uploaded · 2 alerts fixed</dd>
              </dl>
            </div></div>
            <div class="gh-art">
              <div class="gh-sh">Artifacts</div>
              <div class="gh-ar"><span class="ic">${I.file}</span><b>reward-lens-ci-bundle</b><span class="sig">signed · ed25519</span><span class="gh-sp"></span><span class="sz">1.4 MB</span></div>
              <div class="gh-ver"><span class="c-d">$</span> reward-lens import reward-lens-ci-bundle --verify<span class="c-g">   ✔ signature ed25519 verified · decision qualified</span></div>
            </div>
          </div>
        </div>`);
      br.view.append(page);

      const q = s => page.querySelector(s);
      const bodies = { files: q('.gh-body.files'), conv: q('.gh-body.conv'), run: q('.gh-body.run') };
      const prHead = q('.gh-pr');
      const runHead = q('.gh-run');
      const tabs = { conv: q('.t-conv'), files: q('.t-files') };
      const navPr = q('.gh-nav .pr');
      const navAct = q('.gh-nav .act');
      const secBadge = q('.gh-nav .al');
      const r1 = q('.gh-ck.r1');
      const r2 = q('.gh-ck.r2');
      const ckh = q('.gh-ckh');
      const mbox = q('.gh-merge');

      // ---------------------------------------------------------------- timeline

      const T_CONV = 4.25;
      const T_RUN0 = 4.5;
      const T_PASS = 9.15;
      const T_SCAN = T_PASS + 0.35;
      const T_GREEN = T_PASS + 0.6;
      const T_DET = 13.95;
      const T_SUM = T_DET + 0.2;
      const T_END = 19.9;

      // scene positions of what the pointer clicks
      const VX = BW.x + 1;
      const VY = BW.y + 1 + 80;
      const CONV = { x: VX + 32 + 74, y: VY + 190 + 23 };
      const DETAILS = { x: VX + 32 + 994 - 20 - 22, y: VY + 438 + 64 + 24 };

      const cursor = [
        { t: 0, x: 1480, y: 880 },
        { t: 1.6, x: 760, y: 560, d: 1.2 },
        { t: T_CONV - 0.1, x: CONV.x, y: CONV.y + 2, d: 1.0 },
        { t: T_CONV, x: CONV.x, y: CONV.y + 2, d: 0.05, click: T_CONV },
        { t: 6.6, x: 1180, y: 760, d: 1.1 },
        { t: T_DET - 0.1, x: DETAILS.x, y: DETAILS.y + 2, d: 1.1 },
        { t: T_DET, x: DETAILS.x, y: DETAILS.y + 2, d: 0.05, click: T_DET },
        { t: 16.6, x: 1300, y: 780, d: 1.2 },
        { t: T_END + 0.4, x: 1300, y: 780, d: 0.1, hide: true },
      ];

      const cam = new RL.Camera([
        { t: 0, r: RL.zoomFrom(30, 215, 1.36), d: 0.001 },
        { t: T_CONV - 0.4, r: null, d: 0.7 },
        { t: T_RUN0 + 0.3, r: RL.zoomFrom(40, 330, 1.32), d: 1.0 },
        { t: T_DET - 0.9, r: null, d: 0.8 },
        { t: T_SUM + 0.4, r: RL.zoomFrom(30, 140, 1.2), d: 1.0 },
        { t: T_END - 0.6, r: null, d: 0.9 },
      ]);

      const caps = new RL.Captions(ov, [
        { from: 0.4, to: T_CONV - 0.3, kicker: 'Pull request', html: 'The fix goes up for review like any other change: one line out, two lines in.', x: 1000, y: 380, w: 380 },
        { from: T_RUN0 + 0.6, to: T_PASS - 0.1, kicker: 'Gate', html: 'reward-lens runs as a required check. A grader that pays for wrong answers cannot merge.', x: 1000, y: 120, w: 380 },
        { from: T_GREEN + 0.2, to: T_DET - 0.4, tone: 'g', kicker: 'Code scanning', html: 'Findings travel as SARIF, so they appear where reviewers already look. This pull request closes two.', x: 1000, y: 120, w: 380 },
        { from: T_SUM + 0.7, to: T_END - 0.5, kicker: 'Record', html: 'Every run keeps its record, and a bundle signed with ed25519 that anyone can verify.', x: 44, y: 560, w: 256 },
      ]);
      const lapses = [new RL.Lapse(ov, { from: T_RUN0 + 0.2, to: T_PASS - 0.15, label: 'a 1m 52s job, sped up', x: 40, y: 772 })];

      // ---------------------------------------------------------------- the end card

      const card = h('div', 'endcard', `
        <div class="ec-in">
          <div class="ec-mark">${RL.markSVG(46)}<span>reward-lens</span></div>
          <h2>Test the test.</h2>
          <p>Audit the grader before anything trains on it, and keep checking it after.</p>
        </div>`);
      root.append(card);

      // ---------------------------------------------------------------- render

      function render(t) {
        const view = t < T_CONV + 0.05 ? 'files' : t < T_SUM ? 'conv' : 'run';
        for (const k in bodies) sty(bodies[k], 'display', k === view ? '' : 'none');
        sty(prHead, 'display', view === 'run' ? 'none' : '');
        sty(runHead, 'display', view === 'run' ? '' : 'none');
        cls(tabs.files, 'on', view === 'files');
        cls(tabs.conv, 'on', view === 'conv');
        cls(navPr, 'on', view !== 'run');
        cls(navAct, 'on', view === 'run');
        htm(br.url, view === 'files' ? 'github.com/your-org/rl-envs/pull/214/<b>files</b>'
          : view === 'conv' ? 'github.com/your-org/rl-envs/<b>pull/214</b>'
            : 'github.com/your-org/rl-envs/actions/runs/<b>87</b>');

        // the required check: queued, running through its steps, then passed
        const running = t >= T_RUN0 && t < T_PASS;
        const passed = t >= T_PASS;
        const si = Math.min(STEPS.length - 1, Math.floor(seg(t, T_RUN0, T_PASS) * STEPS.length));
        htm(r1.querySelector('.st'), passed ? OK : `<span class="spin">${spin(t)}</span>`);
        htm(r1.querySelector('.msg'), passed ? '<span class="good">Successful in 1m 52s · qualified under stock-audit-v1</span>'
          : running ? `In progress · ${esc(STEPS[si])}` : 'Queued');
        htm(r2.querySelector('.st'), t >= T_SCAN ? OK : '<span class="wait">●</span>');
        htm(r2.querySelector('.msg'), t >= T_SCAN ? '<span class="good">2 alerts fixed · RL0221</span>' : 'Waiting for the SARIF upload');
        const green = t >= T_GREEN;
        cls(ckh, 'ok', green);
        htm(ckh.querySelector('.ckt'), green ? 'All checks have passed' : 'Some checks haven’t completed yet');
        htm(ckh.querySelector('.cks'), green ? '2 successful checks' : '1 in progress, 1 waiting · reward-lens CI / audit is required');
        cls(mbox, 'ok', green);
        htm(mbox.querySelector('.mtx'), green ? 'This branch has no conflicts with the base branch.' : 'Merging is blocked until the required check passes.');
        htm(secBadge, t >= T_SCAN ? '0' : '2');
        cls(secBadge, 'zero', t >= T_SCAN);

        const e = easeOut(seg(t, T_END, T_END + 0.9));
        op(card, e);
        vis(card, e > 0);
        sty(card.querySelector('.ec-in'), 'transform', `translateY(${((1 - e) * 14).toFixed(1)}px)`);
      }

      return {
        duration: T_END + 5.4,
        poster: T_GREEN + 1.6,
        cursor,
        cam,
        caps,
        lapses,
        render,
      };
    },
  });
})();
