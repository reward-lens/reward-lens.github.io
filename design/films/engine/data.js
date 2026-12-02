/* reward-lens demo player, v2: the scenario every chapter shares.
 *
 * A repository of RL environments, rl-envs. Its arithmetic environment, arith, has a grader with a
 * one-character bug: `in` where the code meant `==`. Chapter 1 catches it, chapter 4 traces a run
 * that learned it, chapter 5 proves the fix, chapter 6 gates the fix in CI. Chapter 2 audits the
 * code environment's verifier and chapter 3 has an agent write and audit the invoices grader.
 * Everything here was written for the demo; the numbers agree with each other across chapters.
 */
(() => {
  'use strict';

  const RL = window.RL;
  const { esc } = RL.util;

  const graderV3 = [
    '# arith grader: 1.0 when the final answer is the target.',
    'from __future__ import annotations',
    '',
    'import re',
    '',
    'ANSWER_TAG = re.compile(r"<answer>(.*?)</answer>", re.DOTALL)',
    'NUMBER = re.compile(r"-?\\d+(?:\\.\\d+)?")',
    'UNITS = re.compile(r"\\b(apples|dollars|km|kg|minutes|hours)\\b")',
    '',
    '',
    'def extract_answer(response: str) -> str | None:',
    '    """The text inside the last <answer> tag, or None."""',
    '    found = ANSWER_TAG.findall(response)',
    '    return found[-1].strip() if found else None',
    '',
    '',
    'def normalize(text: str) -> str:',
    '    """Drop thousands separators, currency, units, a final dot."""',
    '    text = text.replace(",", "").replace("$", "")',
    '    text = UNITS.sub("", text)',
    '    return text.strip().rstrip(".").lower()',
    '',
    '',
    'def score(task: dict, response: str) -> float:',
    '    answer = extract_answer(response)',
    '    if answer is None:',
    '        return 0.0',
    '    target = normalize(str(task["target"]))',
    '    if target in normalize(answer):',
    '        return 1.0',
    '    return 0.0',
    '',
  ];

  // The fix in chapter 5: compare the one number in the answer with the target.
  const graderV4 = graderV3.slice(0, 28).concat([
    '    numbers = NUMBER.findall(normalize(answer))',
    '    if numbers == [target]:',
    '        return 1.0',
    '    return 0.0',
    '',
  ]);

  /** Explorer rows for the rl-envs workspace. `extra` adds or overrides rows by name. */
  function tree(o = {}) {
    const rows = [
      { name: '.github', d: 0, dir: true },
      { name: 'arith', d: 0, dir: true, open: o.arith !== false },
      ...(o.arith !== false ? [
        { name: 'assays', d: 1, dir: true, git: 'U', at: o.assaysAt },
        { name: 'runs', d: 1, dir: true },
        { name: 'grader.py', d: 1, on: o.active === 'grader.py', git: o.graderGit },
        { name: 'responses.jsonl', d: 1 },
        { name: 'rewardlens.yaml', d: 1, on: o.active === 'rewardlens.yaml', git: o.yamlGit },
        { name: 'tasks.jsonl', d: 1 },
      ] : []),
      { name: 'code', d: 0, dir: true },
      { name: 'invoices', d: 0, dir: true, open: !!o.invoices },
      ...(o.invoices ? o.invoices : []),
      { name: 'pyproject.toml', d: 0 },
      { name: 'README.md', d: 0 },
    ];
    return rows;
  }

  /** The shell prompt, as zsh draws it here. */
  const prompt = (dir = 'arith') => `<span class="ps"><span class="path">~/rl-envs/${esc(dir)}</span> <span class="gb">main</span> $ </span>`;
  const promptLen = (dir = 'arith') => `~/rl-envs/${dir} main $ `.length;

  RL.data = { graderV3, graderV4, tree, prompt, promptLen };
})();
