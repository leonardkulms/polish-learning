// Story chapters (pilot: chapters 1–3, "Leo und Caro besuchen Kasia in Krakau").
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {boot, state, doneUpTo, today, wait, reply, kind, courseData, solutionFor, ROOT, KEY} = require('./harness');

const {C, RQ, GL} = courseData();
const LX = JSON.parse(fs.readFileSync(path.join(ROOT, 'lex.json'), 'utf8'));
const stories = C.filter(c => c.story);
const NAMES = new Set(['leo', 'caro', 'kasia', 'kraków']);

test('story chapters: title, intro, speakers, every grammar row practised', () => {
  assert.deepEqual(stories.map(c => c.n), [1, 2, 3]);
  for (const c of stories) {
    assert.ok(c.story.t && c.story.i);
    const rows = new Set(c.s.flatMap(x => x[3].map(f => f[1])));
    for (const [id] of c.tb) assert.ok(rows.has(id), `row ${id} never in focus in chapter ${c.n}`);
    for (const x of c.s) if (x[4]) assert.match(x[4], /^(Leo|Caro|Kasia|Mama|Tata)$/);
    assert.equal(c.rd.length, c.s.length, 'the reading text is the episode');
    assert.ok((RQ[c.n] || []).length >= 3);
  }
});

test('story chapters: every Polish word is known by that chapter', () => {
  for (const c of stories) for (const x of c.s) {
    for (const w of x[1].toLowerCase().replace(/[!?.,–]/g, ' ').split(/\s+/).filter(Boolean)) {
      if (NAMES.has(w)) continue;
      const ix = LX.F[w] || [];
      assert.ok(ix.length, `"${w}" unknown (${x[1]})`);
      assert.ok(Math.min(...ix.map(i => LX.L[i][1])) <= c.n, `"${w}" in chapter ${c.n} is from a later chapter (${x[1]})`);
    }
  }
  for (const w of ['Caro', 'Kasia', 'cześć']) assert.ok(GL[w], 'gloss for ' + w);
});

test('flow: 4 story sentences, a short practice round, back to the story with the lines so far', async () => {
  const a = await boot({sample: null, local: true});
  const labs = [];
  for (let k = 0; k < 7; k++) {
    labs.push(a.text('.lab'));
    if (k === 6) break;
    const de = a.text('.de').replace(/^\S+: /, '');
    await a.answer(solutionFor(de) || 'x');
    await a.next();
  }
  assert.ok(labs.slice(0, 4).every((l, i) => l.includes(`Satz ${i + 1} von 13`)), labs.join('\n'));
  assert.ok(!/Geschichte/.test(labs[4]) && !/Geschichte/.test(labs[5]), 'two practice items: ' + labs.slice(4, 6).join(' / '));
  assert.match(labs[6], /Satz 5 von 13/);
  assert.equal(a.$$('.story li').length, 4, 'the four lines so far');
  assert.match(a.text('.story'), /Kasia, czy jesteś tam\?/);
  a.close();
});

test('end of episode: the whole episode with speakers and questions, then chapter 2', async () => {
  const done = doneUpTo(0); for (let i = 0; i < 13; i++) done['1.' + i] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 1, done, count: 20})});
  assert.match(a.text('.lab'), /Kapitel 1 .* Die ganze Episode/);
  assert.match(a.text('.de'), /Geschafft: „Ankunft in Krakau“/);
  assert.equal(a.$$('.rd li').length, 13);
  assert.match(a.text('.rd li'), /^Caro: To jest Kraków!/);
  assert.equal(a.$$('.rqi').length, 3);
  a.$('#rdgo').click(); await wait();
  assert.equal(a.st().read[1], 1);
  assert.match(a.text('.lab'), /Kapitel 2 · Geschichte: Kasias Wohnung · Satz 1 von 13/);
  assert.match(a.text('.story-in'), /Wohnung/);
  a.close();
});

test('no spoilers: episode text hidden in the vocabulary panel until the chapter is read', async () => {
  let a = await boot({sample: null, local: true, state: state({ch: 2, done: doneUpTo(1), read: {1: 1}, count: 20})});
  assert.equal(a.$('#rdb'), null);
  const voc = a.text('#vocbody');
  assert.match(voc, /To jest Kraków!/, 'chapter 1 was read – shown');
  assert.ok(!/To jest moje mieszkanie/.test(voc), 'chapter 2 not read yet – hidden');
  a.close();
});

test('migration v2: ticks from the old chapters 1–3 are cleared, chapter 4+ and the notebook stay', async () => {
  const a = await boot({sample: null, local: true, state: state({sv: 1, ch: 6, done: doneUpTo(5, 12), read: {1: 1, 2: 1, 3: 1, 4: 1, 5: 1}, count: 80})});
  const S = a.st() || {};
  const cards = a.$$('#chs .ch small:first-child').map(x => x.textContent);
  assert.match(cards[0], /neue Episode/); assert.match(cards[2], /neue Episode/); assert.match(cards[3], /12\/12/);
  a.$$('#chs .ch')[0].click(); await wait();
  assert.match(a.text('.lab'), /Kapitel 1 · Geschichte: Ankunft in Krakau · Satz 1 von 13/);
  const T = a.st();
  assert.equal(T.sv, 2);
  assert.ok(!Object.keys(T.done).some(k => /^[123]\./.test(k)), 'old ticks in chapters 1–3 gone');
  assert.ok(T.done['4.0'] && T.done['5.11'], 'chapters 4–5 kept');
  assert.ok(!T.read[1] && T.read[4], 'episode reading pending, old reading texts kept');
  a.close();
});

test('migration: an old chapter-2 position restarts the new episode, other progress stays', async () => {
  const done = doneUpTo(1, 11); for (let i = 0; i < 6; i++) done['2.' + i] = 1;
  const a = await boot({sample: null, local: true, state: state({sv: 0, ch: 2, done, read: {1: 1, 2: 1}, count: 30,
    queue: [{k: 'a', form: 'kawę', wrong: 'kawa', row: '5.1', ch: 5, due: 99, tries: 0, s0: {de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: [], focus: [], ch: 5}}]})});
  assert.match(a.text('.lab'), /Kapitel 2 · Geschichte: Kasias Wohnung · Satz 1 von 13/);
  await a.answer('To jest moje mieszkanie.');
  const S = a.st();
  assert.equal(S.sv, 2);
  assert.ok(!S.done['1.0'], 'old chapter-1 ticks no longer count for the new episode');
  assert.equal(Object.keys(S.done).filter(k => k.startsWith('2.')).length, 1, 'chapter 2 restarted');
  assert.equal(S.queue.length, 1, 'notebook kept');
  a.close();
});

test('generated sentences get the story cast in the prompt', async () => {
  const a = await boot({state: state({ch: 3, done: doneUpTo(2, 13), read: {1: 1, 2: 1}, count: 40, mem: {'1.1': {l: 1, d: today(), n: 1, k: 1}}}),
    sample: async p => kind(p) === 'grade' ? reply({ok: false, corrected: 'x', errors: [{wrong: 'jecie', right: 'jemy', rule: 'r', row: '3.9'}]}) : reply({items: []})});
  await a.answer('Co jecie?', 400);
  const gen = a.prompts.filter(x => ['drill', 'review', 'repeat'].includes(x.kind));
  assert.ok(gen.length, 'prefetch ran');
  for (const g of gen) {
    assert.match(g.p, /Leo und Caro, zwei Freunde aus Berlin/);
    assert.match(g.p, /Bisher passiert: .*Krakau.*Wohnung.*Kasia/s);
  }
  a.close();
});
