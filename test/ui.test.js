// Header, counters, reading screen, toggles.
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, state, doneUpTo, wait} = require('./harness');

test('fresh user: chapter 1 starts with the story, no reading text first', async () => {
  const a = await boot({sample: null});
  assert.deepEqual(a.errors, []);
  assert.match(a.text('.lab'), /Kapitel 1 · Geschichte: Ankunft in Krakau · Satz 1 von 13/);
  assert.match(a.text('.story-in'), /Leo und Caro/);
  assert.equal(a.text('.de'), 'Caro: Das ist Krakau!');
  assert.equal(a.$('#rdb'), null, 'no Lesetext button – it would give the episode away');
  a.close();
});

test('header bar collapses and expands, state survives reload', async () => {
  const a = await boot({sample: null});
  assert.equal(a.$('#hdr').getAttribute('aria-expanded'), 'false');
  assert.equal(a.$('#more').hidden, true);
  a.$('#hdr').click();
  assert.equal(a.$('#hdr').getAttribute('aria-expanded'), 'true');
  assert.equal(a.$('#more').hidden, false);
  assert.equal(a.w.localStorage.getItem('pisz-hdr'), 'open');
  a.$('#hdr').click();
  assert.equal(a.w.localStorage.getItem('pisz-hdr'), 'closed');
  a.close();
});

for (const n of [7, 15, 23]) {
  test(`daily counter shows the real count (${n} done, goal 15)`, async () => {
    const a = await boot({sample: null, state: state({count: 100, correct: 60, read: {1: 1}, today: n})});
    const chip = a.$('#mini span');
    assert.equal(chip.querySelector('b').textContent, n + '/15');
    assert.equal(chip.classList.contains('done'), n >= 15);
    assert.equal(a.text('#stats span').includes('Ziel erreicht'), n >= 15);
    assert.equal(a.$('#prog').style.getPropertyValue('--p'), Math.min(100, Math.round(n / 15 * 100)) + '%');
    a.close();
  });
}

test('reading screen: translation toggle shows and hides the German', async () => {
  const a = await boot({sample: null, visual: true, state: state({ch: 8, done: doneUpTo(7)})});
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
  const a = await boot({sample: null, state: state({ch: 8, done: doneUpTo(7)})});
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('Krakowie'), 'Krakowie → Kraków · Krakau');
  assert.equal(tap('Mieszkam'), 'Mieszkam → mieszkać · wohnen');
  assert.equal(tap('siostra'), 'siostra · Schwester');
  a.close();
});

test('reading screen: capitalised lemmas get glossed too (Polakiem → Polak)', async () => {
  const a = await boot({sample: null, state: state({ch: 7, done: doneUpTo(6)})});
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('Polakiem'), 'Polakiem → Polak · Pole');
  assert.equal(tap('Niemcem'), 'Niemcem → Niemiec · Deutscher');
  a.close();
});

test('reading comprehension: marks right and wrong answers, then the exercise starts', async () => {
  const a = await boot({sample: null, state: state({ch: 8, done: doneUpTo(7)})});
  const qs = a.$$('.rqi');
  assert.equal(qs.length, 3);
  // ch 8 answers: [0, 1, 0] – answer the second one wrongly
  [0, 0, 0].forEach((j, k) => qs[k].querySelector(`.rqo[data-j="${j}"]`).click());
  await wait(50);
  assert.match(a.text('#rqres'), /^2 von 3 richtig/);
  assert.ok(qs[0].querySelector('.rqo[data-j="0"]').classList.contains('ok'));
  assert.ok(qs[1].querySelector('.rqo[data-j="0"]').classList.contains('no'));
  a.$('#rdgo').click(); await wait();
  assert.ok(a.$('#ans'), 'exercise after reading');
  assert.equal(a.text('.de'), 'Ich wohne in Berlin.');
  a.close();
});

test('perfective chapter 21: past forms glossed, forms table marks the form', async () => {
  const a = await boot({sample: null, state: state({ch: 21, done: doneUpTo(20)})});
  assert.equal(a.$$('.ch').length, 22);
  const tap = w => { a.$$('.rd .tw').find(x => x.textContent === w).click(); return a.text('#gbar'); };
  assert.equal(tap('napisałem'), 'napisałem → napisać · schreiben (vollendet)');
  assert.equal(tap('zrobię'), 'zrobię → zrobić · machen (vollendet)');
  a.$('#rdgo').click(); await wait();
  assert.equal(a.text('.de'), 'Ich habe das Buch zu Ende gelesen.');
  assert.match(a.text('.neu'), /21\.4/);
  a.close();
});
