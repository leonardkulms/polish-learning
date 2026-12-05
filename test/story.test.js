// Story chapters (pilot: chapters 1–3, "Leo und Caro besuchen Kasia in Krakau").
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {boot, state, doneUpTo, today, wait, reply, kind, courseData, solutionFor, ROOT, KEY} = require('./harness');

const {C, RQ, GL} = courseData();
const LX = JSON.parse(fs.readFileSync(path.join(ROOT, 'lex.json'), 'utf8'));
const stories = C.filter(c => c.story);
const NAMES = new Set(['leo', 'caro', 'kasia', 'kraków', 'tomek', 'marek', 'ewa', 'paweł', 'ola']);

test('story chapters: title, intro, speakers, every grammar row practised', () => {
  assert.equal(stories.length, 22, 'every chapter is a story');
  for (const c of stories) {
    assert.ok(c.story.t && c.story.i);
    const rows = new Set(c.s.flatMap(x => x[3].map(f => f[1])));
    for (const [id] of c.tb) assert.ok(rows.has(id), `row ${id} never in focus in chapter ${c.n}`);
    for (const x of c.s) if (x[4]) assert.match(x[4], /^(Leo|Caro|Kasia|Mama|Tata|Tomek|Ola|Marek|Ewa|Babcia|Anna)$/);
    assert.equal(c.rd.length, c.s.length, 'the reading text is the episode');
    assert.ok((RQ[c.n] || []).length >= 3);
  }
});

test('story chapters: every Polish word is known by that chapter', () => {
  for (const c of stories) for (const x of c.s) {
    for (const w of x[1].toLowerCase().replace(/[!?.,:;–]/g, ' ').split(/\s+/).filter(Boolean)) {
      if (NAMES.has(w)) continue;
      const ix = LX.F[w] || [];
      assert.ok(ix.length, `"${w}" unknown (${x[1]})`);
      assert.ok(Math.min(...ix.map(i => LX.L[i][1])) <= c.n, `"${w}" in chapter ${c.n} is from a later chapter (${x[1]})`);
    }
  }
  for (const w of ['Caro', 'Kasia', 'cześć', 'Tomek', 'Marek', 'Ewa', 'babcia']) assert.ok(GL[w], 'gloss for ' + w);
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
  assert.ok(labs.slice(0, 4).every((l, i) => l.includes(`Satz ${i + 1} von 12`)), labs.join('\n'));
  assert.ok(!/Geschichte/.test(labs[4]) && !/Geschichte/.test(labs[5]), 'two practice items: ' + labs.slice(4, 6).join(' / '));
  assert.match(labs[6], /Satz 5 von 12/);
  assert.equal(a.$$('.story li').length, 4, 'the four lines so far');
  assert.match(a.text('.story'), /Gdzie jest Kasia\?/);
  a.close();
});

test('end of episode: the whole episode with speakers and questions, then chapter 2', async () => {
  const done = doneUpTo(0); for (let i = 0; i < 13; i++) done['1.' + i] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 1, done, count: 20})});
  assert.match(a.text('.lab'), /Kapitel 1 .* Die ganze Episode/);
  assert.match(a.text('.de'), /Geschafft: „Ankunft in Krakau“/);
  assert.equal(a.$$('.rd li').length, 12);
  assert.match(a.text('.rd li'), /^Jestem Leo\./);
  assert.match(a.$$('.rd li')[4].textContent, /^Caro: Kasia, czy jesteś tam\?/);
  assert.equal(a.$$('.rqi').length, 3);
  a.$('#rdgo').click(); await wait();
  assert.equal(a.st().read[1], 1);
  assert.match(a.text('.lab'), /Kapitel 2 · Geschichte: Kasias Wohnung · Satz 1 von 12/);
  assert.match(a.text('.story-in'), /Wohnung/);
  a.close();
});

test('no spoilers: only read episodes can be re-read from the chapter list', async () => {
  const a = await boot({sample: null, local: true, state: state({ch: 2, done: doneUpTo(1), read: {1: 1}, count: 20})});
  assert.equal(a.$('#rdb'), null);
  a.$('#where').click(); await wait();
  assert.equal(a.$('#v-chapters').hidden, false);
  const [d1, d2] = a.$$('#chs details');
  d1.open = true; d2.open = true; await wait();
  assert.ok(d1.querySelector('[data-rd]'), 'chapter 1 was read – can be read again');
  assert.equal(d2.querySelector('[data-rd]'), null, 'chapter 2 not read yet');
  assert.match(d2.textContent, /2\.1.*Adjektiv m/);
  assert.match(d2.textContent, /zmęczony\s*müde/);
  d1.querySelector('[data-rd]').click(); await wait();
  assert.equal(a.$('#v-story').hidden, false);
  assert.match(a.text('.rd li'), /^Jestem Leo\./);
  a.close();
});

test('migration v4: ticks from earlier versions are cleared, notebook and schedule stay', async () => {
  const a = await boot({sample: null, local: true, state: state({sv: 3, ch: 6, done: doneUpTo(5, 12), read: {1: 1, 2: 1, 3: 1, 4: 1, 5: 1}, count: 80,
    mem: {'5.1': {l: 3, d: 1e9, n: 3, k: 3}},
    queue: [{k: 'a', form: 'kawę', wrong: 'kawa', row: '5.1', ch: 5, due: 99, tries: 0, s0: {de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: [], focus: [], ch: 5}}]})});
  const cards = a.$$('#chs .ch small:first-child').map(x => x.textContent);
  for (let i = 0; i < 5; i++) assert.match(cards[i], /neue Episode/);
  assert.match(a.text('.lab'), /Kapitel 6 · Geschichte: Der leere Kühlschrank · Satz 1 von 12/);
  await a.answer('Rano nie ma mleka.');
  const T = a.st();
  assert.equal(T.sv, 4);
  assert.deepEqual(Object.keys(T.done), ['6.0']);
  assert.equal(T.queue.length, 1, 'notebook kept');
  assert.equal(T.mem['5.1'].l, 3, 'review schedule kept');
  a.$$('#chs .ch')[0].click(); await wait();
  assert.match(a.text('.lab'), /Kapitel 1 · Geschichte: Ankunft in Krakau · Satz 1 von 12/);
  a.close();
});

test('generated sentences get the story cast in the prompt', async () => {
  const a = await boot({state: state({ch: 3, done: doneUpTo(2, 13), read: {1: 1, 2: 1}, count: 40, mem: {'1.1': {l: 1, d: today(), n: 1, k: 1}},
    queue: [{k: 'z', form: 'śpiewaliście', wrong: '', row: null, ch: 3, due: 0, tries: 0, s0: {de: 'Ihr habt gesungen.', pl: 'Śpiewaliście.', alts: [], focus: [], ch: 3}}]}),
    sample: async p => kind(p) === 'grade' ? reply({ok: false, corrected: 'x', errors: [{wrong: 'jecie', right: 'jemy', rule: 'r', row: '3.9'}]}) : reply({items: []})});
  await a.answer('Co jecie?', 400);
  const gen = a.prompts.filter(x => ['drill', 'review', 'repeat'].includes(x.kind));
  assert.ok(gen.length, 'prefetch ran (a mistake with no Tatoeba sentence forces a generated repeat)');
  for (const g of gen) {
    assert.match(g.p, /Leo und Caro, zwei Freunde aus Berlin/);
    assert.match(g.p, /Bisher passiert: .*Kasia.*Wohnung/s);
    assert.match(g.p, /Noch NICHT gelernt – darf nicht vorkommen: Genitiv – auch kein Besitz mit Namen wie „Kasias Haus“/, 'chapter 3: genitive not yet');
    assert.match(g.p, /Vergangenheit/);
  }
  a.close();
});

test('grading prompt: chcieć takes accusative or genitive, and lists grammar not learned yet', async () => {
  const done = doneUpTo(3); for (let i = 0; i < 5; i++) done['4.' + i] = 1;
  const a = await boot({state: state({ch: 4, done, count: 30}),
    sample: async p => kind(p) === 'grade' ? reply({ok: true, corrected: '', errors: []}) : reply({items: []})});
  await a.answer('Co chętnie pijesz?', 300);
  const g = a.prompts.find(x => x.kind === 'grade');
  assert.ok(g, 'a grade prompt was sent');
  assert.match(g.p, /Nach chcieć sind Akkusativ \(chcesz mleko/);
  assert.match(g.p, /Kapitel 4\. Noch NICHT gelernt – darf nicht vorkommen: Genitiv/);
  a.close();
});

test('generator is told which words came up too often lately (często …)', async () => {
  const recent = ['często piję kawę', 'często czytam', 'jemy często obiad', 'mam psa', 'często gramy'];
  const a = await boot({state: state({ch: 4, done: doneUpTo(3), read: {1: 1, 2: 1, 3: 1}, count: 30, recent}),
    sample: async p => kind(p) === 'grade' ? reply({ok: false, corrected: 'Co lubisz pić?', errors: [{wrong: 'pijesz', right: 'lubisz pić', rule: 'x', row: '4.9'}]}) : reply({items: []})});
  await a.answer('Co chętnie pijesz?', 400);
  const g = a.prompts.find(x => x.kind !== 'grade' && /Noch NICHT gelernt/.test(x.p));
  assert.ok(g, 'a generation prompt was sent: ' + a.prompts.map(x => x.kind).join());
  assert.match(g.p, /zu oft vor – verwende sie in diesen Sätzen nicht.*: często/);
  a.close();
});
