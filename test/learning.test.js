// Pisz → Popraw → Powtórz: grading, notebook, spaced repetition, generated exercises.
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, state, doneUpTo, today, wait, reply, kind, solutionFor, MODEL} = require('./harness');

const wrongKawa = () => reply({ok: false, corrected: 'Piję kawę.', errors: [{wrong: 'kawa', right: 'kawę', rule: 'Akk.', row: '5.1'}]});

test('wrong answer: form goes into the notebook, row drops to level 1, model is shown', async () => {
  const a = await boot({sample: async p => kind(p) === 'grade' ? wrongKawa() : reply({items: []}),
    state: state({ch: 5, done: doneUpTo(4), count: 50, correct: 40, read: {5: 1}, mem: {'5.1': {l: 3, d: today() + 5, n: 3, k: 3}}})});
  await a.answer('Piję kawa.');
  const S = a.st();
  assert.deepEqual(S.queue.map(q => q.form), ['kawę']);
  assert.equal(S.mem['5.1'].l, 1);
  assert.equal(S.mem['5.1'].d, today() + 1, 'error → due tomorrow');
  assert.equal(S.correct, 40);
  assert.match(a.text('.verdict'), /Popraw/);
  assert.match(a.text('#msg'), new RegExp('Geprüft von: .*' + 'Haiku|' + MODEL));
  a.close();
});

test('grading prompt is cached, generation prompts are not', async () => {
  const a = await boot({state: state({ch: 5, done: doneUpTo(4), count: 50, read: {5: 1}})});
  await a.answer('Piję kawa.', 300);
  const g = a.prompts.find(x => x.kind === 'grade'), gen = a.prompts.filter(x => ['drill', 'review', 'repeat'].includes(x.kind));
  assert.ok(g && g.o.cache !== false, 'grading may use the cache');
  assert.ok(gen.length > 0, 'prefetch ran');
  gen.forEach(x => assert.equal(x.o.cache, false, x.kind + ' must bypass the cache'));
  a.close();
});

test('"War richtig" appeal reverts the error', async () => {
  const a = await boot({sample: async p => kind(p) === 'grade' ? wrongKawa() : reply({items: []}),
    state: state({ch: 5, done: doneUpTo(4), count: 50, correct: 40, read: {5: 1}, mem: {'5.1': {l: 3, d: today() + 5, n: 3, k: 3}}})});
  await a.answer('Piję kawa.');
  assert.ok(a.$('#appeal'));
  a.$('#appeal').click(); await wait();
  const S = a.st();
  assert.equal(S.queue.length, 0);
  assert.equal(S.mem['5.1'].l, 3);
  assert.equal(S.correct, 41);
  assert.match(a.text('.verdict'), /Dobrze/);
  await a.next(); a.$('#sol').click(); await wait();
  assert.equal(a.$('#appeal'), null, 'no appeal after looking at the solution');
  a.close();
});

test('notebook entry clears after correct answers in new sentences, without help', async () => {
  const s0 = {de: 'Er trinkt morgens Kaffee.', pl: 'On pije rano kawę.', alts: [], focus: [], ch: 5};
  const a = await boot({sample: null, state: state({ch: 6, done: doneUpTo(5), count: 60, correct: 40, read: {6: 1},
    queue: [{k: 'a', form: 'kawę (Akkusativ)', wrong: 'kawa', row: null, ch: 5, due: 0, tries: 3, s0}],
    recent: ['dzisiaj pijemy kawę', 'piję kawę', 'kawa jest dobra']})});
  assert.deepEqual(a.$$('.book .f').map(x => x.textContent), ['kawę'], 'bogus label stripped on load');
  // Repeats come back in *new* sentences containing the form; answer each one correctly.
  let cleared = false, reps = 0;
  for (let k = 0; k < 12 && !cleared; k++) {
    const isRep = /^Wiederholung/.test(a.text('.lab')), sol = solutionFor(a.text('.de'));
    if (isRep && sol) {
      reps++;
      await a.answer(sol);
      assert.match(a.text('.verdict'), /Dobrze/);
      cleared = /„kawę“ sitzt jetzt/.test(a.text('.good'));
    } else { a.$('#sol').click(); await wait(); }
    await a.next();
  }
  assert.ok(cleared, 'cleared after ' + reps + ' correct repeats');
  assert.ok(reps <= 3, 'needed ' + reps + ' correct repeats');
  assert.ok(!a.st().queue.some(q => q.form === 'kawę'));
  assert.equal(a.st().mastered, 1);
  a.close();
});

test('bogus corrections never enter the notebook', async () => {
  const s0 = {de: 'Er trinkt morgens Kaffee.', pl: 'On pije rano kawę.', alts: [], focus: [], ch: 5};
  const Q = [{k: 'a', form: 'śniadanie', wrong: 'rano', row: null, ch: 5, due: 99, tries: 5, s0},
    {k: 'b', form: 'kawy', wrong: 'kawa', row: '5.1', ch: 5, due: 99, tries: 0, s0},
    {k: 'c', form: 'pije', wrong: 'piję', row: '4.7', ch: 5, due: 99, tries: 0, s0}];
  const a = await boot({state: state({ch: 6, done: doneUpTo(5), queue: Q, count: 60, correct: 40, read: {6: 1}}),
    sample: async p => kind(p) === 'grade'
      ? reply({ok: false, corrected: 'Nie mam samochodu.', errors: [{wrong: 'kawa', right: 'kawa', rule: 'r', row: '5.1'}, {wrong: '', right: 'śniadanie', rule: 'r', row: null}]})
      : reply({items: []})});
  // forms not in their own sentence are dropped (śniadanie) or re-anchored (kawy → kawę) on load
  assert.deepEqual(a.$$('.book .f').map(x => x.textContent), ['kawę', 'pije']);
  await a.answer('Nie mam samochod', 200);
  const forms = a.st().queue.map(q => q.form);
  assert.deepEqual(forms, ['kawę', 'pije']);
  assert.ok(!forms.includes('śniadanie'), 'form not in the solution');
  assert.ok(!forms.includes('kawa'), 'no-op correction');
  a.close();
});

test('daily rhythm mixes chapter, Verb-Training and Tatoeba; drill covers all persons', async () => {
  const a = await boot({state: state({ch: 5, done: doneUpTo(4, 12), count: 50, correct: 40, read: {5: 1}, pers: [40, 5, 35, 6, 1, 7],
    queue: [{k: 'a', form: 'kawę', wrong: 'kawa', row: '5.1', ch: 5, due: 99, tries: 0, s0: {de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: [], focus: [], ch: 5}}]})});
  const labs = [];
  for (let k = 0; k < 8 && a.$('#ans'); k++) {
    labs.push(a.text('.lab'));
    await a.answer('x'); await a.next(150);
  }
  assert.ok(labs.some(l => /^Kapitel 5/.test(l)));
  assert.ok(labs.some(l => /^Verb-Training/.test(l)));
  assert.ok(labs.some(l => /Tatoeba/.test(l)));
  const drill = a.prompts.find(x => x.kind === 'drill').p;
  const persons = [...drill.matchAll(/^\d\. \S+ – Form „[^“]+“ \(([^,]+),/gm)].map(m => m[1]);
  assert.equal(new Set(persons).size, 6, 'six different persons: ' + persons.join(', '));
  assert.deepEqual(a.errors, []);
  a.close();
});

test('"Weiter" never waits for Claude once buffers are filled', async () => {
  let n = 0;
  const slow = o => new Promise(r => setTimeout(() => r(reply(o)), 120));
  const a = await boot({state: state({ch: 5, done: doneUpTo(4, 12), count: 50, correct: 40, read: {5: 1}, mem: {'1.1': {l: 1, d: today(), n: 1, k: 1}}}),
    sample: async p => {
      n++;
      switch (kind(p)) {
        case 'drill': return slow({items: [...p.matchAll(/^(\d)\. \S+ – Form „([^“]+)“/gm)].map(m => ({n: +m[1], de: 'Drill ' + m[2] + ' ' + n + '.', pl: 'Tak, ' + m[2] + ' ' + n + '.'}))});
        case 'review': return slow({items: [1, 2, 3, 4].map(k => ({de: 'Review ' + n + k + '.', pl: 'Jestem tutaj ' + n + k + '.', alts: [], focus: [['jestem', '1.1']]}))});
        case 'repeat': return slow({de: 'Repeat ' + n + '.', pl: 'Piję kawę ' + n + '.', alts: [], focus: [['kawę', '5.1']]});
        default: return slow({ok: false, corrected: 'x', errors: [{wrong: 'kawa', right: 'kawę', rule: 'r', row: '5.1'}]});
      }
    }});
  for (let k = 0; k < 12; k++) {
    await a.answer('Piję kawa', 400);        // grading + time spent reading the correction
    a.$('#nx').click();
    assert.equal(a.$('.load'), null, 'item ' + k + ' had to wait');
    await wait(20);
  }
  a.close();
});

test('free writing: correction, errors into the notebook, task done', async () => {
  let wp = '';
  const a = await boot({state: state({ch: 1, done: doneUpTo(1, 13), count: 13, correct: 11, read: {1: 1}, today: 1}),
    sample: async p => {
      if (kind(p) === 'write') { wp = p; return reply({corrected: 'Jestem Leo. To jest mój pies.', errors: [{wrong: 'jestam', right: 'jestem', rule: 'ja-Form auf -m.', row: '1.1', pl: 'Jestem Leo.', de: 'Ich bin Leo.'}], good: 'Gute kurze Sätze.', tip: 'Achte auf -m.'}); }
      return reply({ok: true, corrected: 'x', errors: []});
    }});
  for (let k = 0; k < 6 && !/Freies Schreiben/.test(a.text('.lab')); k++) {
    if (a.$('#rdgo')) { a.$('#rdgo').click(); await wait(); continue; }
    a.$('#sol').click(); await wait(); await a.next();
  }
  assert.match(a.text('.lab'), /Freies Schreiben/);
  assert.match(a.text('.cn'), /Achtung, Deutsch/);
  a.$('#ans').value = 'Jestam Leo. To jest mój pies.'; a.$('#wgo').click(); await wait(150);
  assert.ok(wp.includes('Stell dich vor'));
  assert.equal(a.text('.errs li .w'), 'jestam → jestem');
  const S = a.st();
  assert.ok(S.queue.some(q => q.form === 'jestem' && q.s0.de === 'Ich bin Leo.'));
  assert.deepEqual(S.wrote, {1: 1});
  assert.equal(S.mem['1.1'].l, 1);
  a.close();
});

test('listening mode: speaks Polish, checks locally, tolerates missing diacritics', async () => {
  const a = await boot({state: state({ch: 3, done: doneUpTo(2, 11), count: 22, correct: 18})});
  a.$$('.modes button')[1].click(); await wait();
  assert.match(a.text('.lab'), /^Hören/);
  const said = () => a.spoken.at(-1);
  assert.equal(said().rate, 0.9);
  a.$('#pl2').click();
  assert.equal(said().rate, 0.65, 'slow replay');
  const before = a.prompts.length;
  await a.answer(said().text);
  assert.match(a.text('.verdict'), /Dobrze/);
  await a.next();
  const t = said().text.replace(/ł/g, 'l').replace(/ę/g, 'e').replace(/ą/g, 'a').replace(/[żź]/g, 'z').replace(/ś/g, 's').replace(/ó/g, 'o').replace(/ć/g, 'c').replace(/ń/g, 'n');
  await a.answer(t);
  assert.match(a.text('.verdict'), /Dobrze/);
  await a.next();
  await a.answer('coś zupełnie innego');
  assert.match(a.text('.verdict'), /Popraw/);
  assert.equal(a.prompts.length, before, 'listening never calls Claude');
  assert.deepEqual(a.st().lst, {n: 3, ok: 2});
  a.$$('.modes button')[0].click(); await wait();
  assert.equal(a.st().mode, 'write');
  a.close();
});
