// The AI-check evaluation (tools/eval-ai.js): test cases, response parsing, scoring – without network.
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, state, doneUpTo, courseData} = require('./harness');
const {messages, parse} = require('../tools/ai-check.js');
const ev = require('../tools/eval-ai.js');

const all = ev.cases();

test('cases: course sentences, balanced, mistakes name the correction', () => {
  const ok = all.filter(c => c.ok).length, bad = all.length - ok;
  assert.ok(ok >= 12 && bad >= 12, `${ok} correct / ${bad} mistakes`);
  for (const c of all) {
    assert.ok(c.pl, c.de);
    assert.notEqual(c.answer.toLowerCase().replace(/[.?!]/g, ''), c.pl.toLowerCase().replace(/[.?!]/g, ''));
    if (!c.ok) assert.ok(c.right && c.pl.toLowerCase().includes(c.right.toLowerCase()), `"${c.right}" in "${c.pl}"`);
  }
  const s = ev.subset(all, 10);
  assert.equal(s.length, 10);
  assert.equal(s.filter(c => c.ok).length, 5);
});

test('cases: the local checker rejects every one (that is when the AI would be asked)', {timeout: 60000}, async () => {
  const {C} = courseData();
  for (const c of all) {
    const ch = C.find(x => x.s.some(s => s[0] === c.de)), i = ch.s.findIndex(s => s[0] === c.de);
    const done = doneUpTo(ch.n - 1); for (let k = 0; k < i; k++) done[ch.n + '.' + k] = 1;
    const a = await boot({local: true, sample: null, settle: 150, state: state({ch: ch.n, done, read: {[ch.n]: 1}, count: 90})});
    assert.equal(a.text('.de').replace(/^\S+: /, ''), c.de);   // story lines carry the speaker
    await a.answer(c.answer, 60);
    assert.match(a.text('.verdict'), /Popraw/, `local checker accepted "${c.answer}" – not a useful AI case`);
    a.close();
  }
});

test('prompt carries sentence, reference, alternatives and answer', () => {
  const m = messages({de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: ['Ja piję kawę.'], answer: 'Piję kawa.'});
  assert.equal(m[0].role, 'system');
  for (const s of ['Ich trinke Kaffee.', 'Piję kawę.', 'Ja piję kawę.', 'Piję kawa.', '"ok"']) assert.ok(m[1].content.includes(s), s);
});

test('parse: plain, fenced, reasoning, string booleans, garbage', () => {
  assert.deepEqual(parse('{"ok": true}'), {ok: true, wrong: '', right: ''});
  assert.deepEqual(parse('```json\n{"ok": false, "wrong": "kawa", "right": "kawę"}\n```'), {ok: false, wrong: 'kawa', right: 'kawę'});
  assert.deepEqual(parse('<think>maybe {"ok": true}</think>Final: {"ok": false, "wrong": "pies", "right": "psa"}'), {ok: false, wrong: 'pies', right: 'psa'});
  assert.deepEqual(parse('{"ok": "true"}'), {ok: true, wrong: '', right: ''});
  assert.equal(parse('Die Antwort ist richtig.'), null);
  assert.equal(parse(''), null);
});

// Fake OpenRouter: each "model" answers by a rule.
const fake = rule => async (url, opt) => {
  const body = JSON.parse(opt.body), u = body.messages[1].content;
  const answer = u.match(/Learner's answer: "([^"]*)"/)[1], c = all.find(x => x.answer === answer);
  const out = rule(c, body.model);
  if (out === 429) return {ok: false, status: 429, json: async () => ({error: {message: 'Rate limit exceeded: free-models-per-day'}})};
  return {ok: true, status: 200, json: async () => ({choices: [{message: {content: out}}]})};
};

test('scoring: perfect, always-yes, broken and rate-limited models', async () => {
  const quiet = () => {};
  const perfect = await ev.run({models: ['m'], key: 'k', delay: 0, log: quiet,
    fetchImpl: fake(c => JSON.stringify(c.ok ? {ok: true} : {ok: false, wrong: 'x', right: c.right}))});
  let s = perfect.models.m.score;
  assert.equal(s.accuracy, 1); assert.equal(s.falseAccept, 0); assert.equal(s.rightWordFound, 1);

  const yes = await ev.run({models: ['m'], key: 'k', delay: 0, log: quiet, fetchImpl: fake(() => '{"ok": true}')});
  s = yes.models.m.score;
  assert.equal(s.falseAccept, all.filter(c => !c.ok).length, 'every mistake let through');
  assert.equal(s.falseReject, 0);

  const junk = await ev.run({models: ['m'], key: 'k', delay: 0, log: quiet, fetchImpl: fake(() => 'Gut gemacht!')});
  assert.equal(junk.models.m.score.unparsable, all.length);
  assert.equal(junk.models.m.score.accuracy, 0);

  let n = 0;
  const limited = await ev.run({models: ['m'], key: 'k', delay: 0, log: quiet, fetchImpl: fake(() => (++n > 3 ? 429 : '{"ok": true}'))});
  assert.equal(limited.models.m.score.asked, 4, 'stops at the first 429');
  assert.match(limited.models.m.score.httpErrors[0], /^429/);
  assert.match(ev.table(perfect), /m \| 100% \| 0 \| 0 \| 100%/);
});

test('a correction towards the wrong person is anchored to the German sentence (sie spricht → rozmawia, not rozmawiam)', async () => {
  const {boot, state, doneUpTo, kind, reply} = require('./harness');
  const done = doneUpTo(6); for (let i = 0; i < 8; i++) done['7.' + i] = 1;
  const a = await boot({state: state({ch: 7, done, count: 90}),
    sample: async p => kind(p) === 'grade'
      ? reply({ok: false, corrected: 'Często rozmawiam z mamą.', errors: [{wrong: 'rozmawiem', right: 'rozmawiam', rule: 'Die ich-Form endet auf -am.', row: '7.7'}]})
      : reply({items: []})});
  assert.equal(a.text('.de'), 'Sie spricht oft mit Mama.');
  await a.answer('Często rozmawiem z mamą.', 300);
  assert.match(a.text('.fixd'), /Często rozmawia z mamą/);
  assert.match(a.text('.errs'), /rozmawiem\s*→\s*rozmawia(?!m)/);
  assert.match(a.text('.errs'), /Der deutsche Satz verlangt/);
  assert.equal(a.st().queue[0].form, 'rozmawia');
  a.close();
});
