// Header, counters, reading screen, toggles.
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, state, doneUpTo, wait} = require('./harness');

test('fresh user: chapter 1 starts with the story, no reading text first', async () => {
  const a = await boot({sample: null});
  assert.deepEqual(a.errors, []);
  assert.match(a.text('.lab'), /Kapitel 1 · Geschichte: Ankunft in Krakau · Satz 1 von 12/);
  assert.match(a.text('.story-in'), /Leo erzählt/);
  assert.equal(a.text('.de'), 'Ich bin Leo.');
  assert.equal(a.$('#rdb'), null, 'no Lesetext button – it would give the episode away');
  a.close();
});

for (const n of [7, 15, 23]) {
  test(`daily counter shows the real count (${n} done, goal 15)`, async () => {
    const a = await boot({sample: null, state: state({count: 100, correct: 60, read: {1: 1}, today: n})});
    assert.equal(a.$('#mini b').textContent, String(n));
    assert.match(a.text('#mini'), /\/ 15 heute/);
    assert.equal(a.$('#mini').classList.contains('done'), n >= 15);
    assert.equal(a.text('#stats').includes('Ziel erreicht'), n >= 15);
    a.close();
  });
}

// the episode is read at the end of each chapter: all story sentences done, not read yet
const atEnd = (n, extra = {}) => { const done = doneUpTo(n, 20); return state(Object.assign({ch: n, done, count: 90}, extra)); };

test('reading screen: translation toggle shows and hides the German', async () => {
  const a = await boot({sample: null, visual: true, state: atEnd(8)});
  const vis = () => a.w.getComputedStyle(a.$('.rd .tr')).display;
  assert.equal(vis(), 'none');
  a.$('#trb').click();
  assert.equal(vis(), 'block');
  assert.equal(a.text('#trb'), 'Übersetzung verbergen');
  a.$('#trb').click();
  assert.equal(vis(), 'none');
  a.close();
});

test('reading screen: tapping a word shows base form and gloss (ch 8)', async () => {
  const a = await boot({sample: null, state: atEnd(8)});
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('Krakowie'), 'Krakowie → Kraków · Krakau');
  assert.equal(tap('mieszka'), 'mieszka → mieszkać · wohnen');
  assert.equal(tap('kawiarnia'), 'kawiarnia · Café');
  assert.equal(a.$$('.rd .sp').length, 1, 'mostly narration; the one speaker is a label, not a tappable word');
  a.close();
});

test('reading screen: capitalised lemmas get glossed too (Niemką → Niemka)', async () => {
  const a = await boot({sample: null, state: atEnd(7)});
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('Niemką'), 'Niemką → Niemka · Deutsche');
  a.close();
});

test('reading comprehension at the end of the episode, then the next chapter starts', async () => {
  const a = await boot({sample: null, state: atEnd(8)});
  const qs = a.$$('.rqi');
  assert.equal(qs.length, 3);
  // ch 8 answers: [0, 0, 1] – answer the third one wrongly
  [0, 0, 0].forEach((j, k) => qs[k].querySelector(`.rqo[data-j="${j}"]`).click());
  await wait(50);
  assert.match(a.text('#rqres'), /^2 von 3 richtig/);
  assert.ok(qs[0].querySelector('.rqo[data-j="0"]').classList.contains('ok'));
  assert.ok(qs[2].querySelector('.rqo[data-j="0"]').classList.contains('no'));
  a.$('#rdgo').click(); await wait();
  assert.equal(a.text('.de'), 'Das sind Kasias Kollegen.');
  a.close();
});

test('perfective chapter 21: past and future forms glossed, mistakes point to the aspect rows', async () => {
  const a = await boot({sample: null, state: atEnd(21)});
  assert.equal(a.$$('.ch').length, 22);
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('kupiłem'), 'kupiłem → kupić · kaufen (vollendet)');
  assert.equal(tap('ugotowała'), 'ugotowała → ugotować · kochen (vollendet)');
  a.close();
  const done = doneUpTo(20); for (let i = 0; i < 8; i++) done['21.' + i] = 1;
  const b = await boot({sample: null, local: true, state: state({ch: 21, done, count: 90})});
  assert.equal(b.text('.de'), 'Kasia: Caro, hast du das Buch schon zu Ende gelesen?');
  await b.answer('Caro, czytałaś już książkę?');
  assert.match(b.text('.errs'), /czytałaś → przeczytałaś/);
  assert.match(b.text('.errs'), /21\.4/);
  b.close();
});

test('place names that differ in Polish are given with the task, twice', async () => {
  const done = doneUpTo(5); for (let i = 0; i < 10; i++) done['6.' + i] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 6, done, count: 60})});
  assert.equal(a.text('.de'), 'Caro und ich sind aus Berlin, und Kasia ist aus Krakau.');
  assert.match(a.$$('.neu').map(x => x.textContent).join(' '), /Name: Krakau = Kraków/);
  await a.answer('Caro i ja jesteśmy z Berlina, a Kasia jest z Krakowa.');
  assert.equal(a.st().nm.Krakau, 1);
  a.close();
  const b = await boot({sample: null, local: true, state: state({ch: 6, done, count: 60, nm: {Krakau: 2}})});
  assert.equal(b.text('.de'), 'Caro und ich sind aus Berlin, und Kasia ist aus Krakau.');
  assert.doesNotMatch(b.$$('.neu').map(x => x.textContent).join(''), /Name:/);
  b.close();
});

test('new chapter words are given with the task the first time (zmęczony in chapter 2)', async () => {
  const done = doneUpTo(1); done['2.0'] = 1; done['2.1'] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 2, done, count: 20, seen: {'2.1': 1, '2.7': 1}, vs: {pies: 1, tu: 1, i: 1}})});
  assert.equal(a.text('.de'), 'Hier ist ein Hund. Er ist alt und müde.');
  const neu = a.$$('.neu').map(x => x.textContent).join(' ');
  assert.match(neu, /Neues Wort:.*zmęczony = müde/, neu);
  assert.doesNotMatch(neu, /pies/, 'words met before are not new');
  assert.match(neu, /stary = alt/);
  await a.answer('Tu jest pies. Jest stary i zmęczony.');
  assert.equal(a.st().vs['zmęczony'], 1);
  a.close();
});

test('no "Neues Wort" hint for a homograph (droga = Weg, not teuer)', async () => {
  const a = await boot({sample: null, state: state({ch: 2, done: doneUpTo(1), read: {1: 1}, count: 20})});
  assert.ok(!a.w.document.body.innerHTML.includes('Czy to dobra droga'), 'the Tatoeba sentence is gone');
  a.close();
  const tat = require('../tat.json');
  assert.ok(!tat.some(x => /\bdroga\b/.test(x[2]) && !/teuer/.test(x[1])), 'tat.json has no "droga = Weg" sentences');
});

test('a correct answer shows the rules it applied, like a mistake would', async () => {
  const done = doneUpTo(1); done['2.0'] = 1; done['2.1'] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 2, done, count: 20, vs: {pies: 1, tu: 1, i: 1}})});
  await a.answer('Tu jest pies. Jest stary i zmęczony.');
  assert.match(a.text('.verdict'), /Dobrze/);
  assert.match(a.text('.okl'), /stary\s*2\.1 Adjektiv m: Maskulinum: -y/);
  assert.match(a.text('.okl'), /zmęczony/);
  assert.ok(a.$('.okl .tref[data-row="2.1"]'));
  a.close();
});
