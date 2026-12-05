// The app shell: views, header, settings, design switch, intro, chapter list and the vocabulary trainer.
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, state, doneUpTo, wait} = require('./harness');

const tab = (a, v) => a.$(`.tabbar button[data-v="${v}"]`);
const visible = a => a.$$('main>.view').filter(x => !x.hidden).map(x => x.id);

test('views: tab bar, chapter label and menu switch between story, words, notebook, chapters and settings', async () => {
  const a = await boot({sample: null, state: state({ch: 3, done: doneUpTo(2), read: {1: 1, 2: 1}, count: 30})});
  assert.deepEqual(visible(a), ['v-story']);
  assert.equal(a.text('#whereT'), 'Essen bei Kasia');
  assert.equal(a.$$('#prog span').length, 14, 'one segment per episode sentence');
  assert.equal(a.$('#prog span.c') !== null, true, 'current sentence marked');
  tab(a, 'words').click(); await wait();
  assert.deepEqual(visible(a), ['v-words']);
  assert.equal(tab(a, 'words').getAttribute('aria-current'), 'page');
  tab(a, 'book').click(); await wait();
  assert.deepEqual(visible(a), ['v-book']);
  assert.match(a.text('#book'), /Nichts offen/);
  a.$('#where').click(); await wait();
  assert.deepEqual(visible(a), ['v-chapters']);
  assert.equal(a.$$('#chs .ch').length, 22);
  assert.equal(a.$('#chs .ch[aria-current="true"]').dataset.n, '3');
  a.$('#menu').click(); await wait();
  assert.deepEqual(visible(a), ['v-more']);
  a.$('#menu').click(); await wait();
  assert.deepEqual(visible(a), ['v-story']);
  a.$('#where').click(); await wait();
  a.$$('#chs .ch')[4].click(); await wait();
  assert.deepEqual(visible(a), ['v-story']);
  assert.match(a.text('.lab'), /Kapitel 5 · Geschichte: Kasias Bruder/);
  assert.deepEqual(a.errors, []);
  a.close();
});

test('the grammar table opens as its own view and counts as help while writing', async () => {
  const a = await boot({sample: null, state: state({ch: 2, done: doneUpTo(1), read: {1: 1}, count: 20})});
  a.$('#menu').click(); a.$('#tblopen').click(); await wait();
  assert.deepEqual(visible(a), ['v-table']);
  assert.match(a.text('#tblbody'), /2\.1/);
  tab(a, 'story').click(); await wait();
  assert.match(a.text('#sheet .used'), /Hilfe benutzt/);
  a.close();
});

test('notebook view lists the open forms; the tab shows how many', async () => {
  const a = await boot({sample: null, state: state({ch: 6, done: doneUpTo(5), count: 70,
    queue: [{k: 'a', form: 'kawę', wrong: 'kawa', row: '5.1', ch: 5, due: 0, tries: 1, s0: {de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: [], focus: [], ch: 5}}]})});
  assert.equal(a.text('#bookn'), '\u00a0·\u00a01');
  tab(a, 'book').click(); await wait();
  assert.equal(a.text('#book .count'), '1');
  assert.match(a.text('#book .gh'), /5\.1\s*f Nomen\s*1/);
  assert.match(a.text('#book .book li'), /kawa\s*→\s*kawę/);
  a.close();
});

test('design switch: Podróż via settings or ?design=c, remembered; theme too', async () => {
  let a = await boot({sample: null, state: state({ch: 15, done: doneUpTo(14), count: 150})});
  assert.equal(a.w.document.documentElement.dataset.design, undefined);
  a.$('#menu').click();
  a.$('#dsg [data-d="c"]').click(); await wait();
  assert.equal(a.w.document.documentElement.dataset.design, 'c');
  assert.equal(a.w.localStorage.getItem('pisz-design'), 'c');
  assert.equal(a.$('#dsg [data-d="c"]').getAttribute('aria-pressed'), 'true');
  assert.match(a.text('#trip'), /KAPITEL 15 VON 22/);
  assert.match(a.$('#trip').innerHTML, /Gdańsk/);
  assert.match(a.text('#trip .stamp'), /KRAKÓW\s*14\s*GESCHAFFT/, 'postmark of the last finished episode');
  a.$('#thm [data-t="dark"]').click();
  assert.equal(a.w.document.documentElement.dataset.theme, 'dark');
  assert.equal(a.w.localStorage.getItem('pisz-theme'), 'dark');
  a.$('#dsg [data-d="b"]').click();
  assert.equal(a.w.document.documentElement.dataset.design, undefined);
  a.close();
  a = await boot({sample: null, url: 'https://x.test/?design=c'});
  assert.equal(a.w.document.documentElement.dataset.design, 'c');
  assert.equal(a.w.localStorage.getItem('pisz-design'), 'c');
  a.close();
  a = await boot({sample: null, storage: {'pisz-design': 'c', 'pisz-theme': 'light'}});
  assert.equal(a.w.document.documentElement.dataset.design, 'c');
  assert.equal(a.w.document.documentElement.dataset.theme, 'light');
  a.close();
});

test('intro: shown once to a new learner, then the story', async () => {
  let a = await boot({sample: null});
  assert.deepEqual(visible(a), ['v-intro']);
  a.$('#introgo').click(); await wait();
  assert.deepEqual(visible(a), ['v-story']);
  assert.equal(a.w.localStorage.getItem('pisz-intro'), '1');
  a.close();
  a = await boot({sample: null, storage: {'pisz-intro': '1'}});
  assert.deepEqual(visible(a), ['v-story']);
  a.$('#menu').click(); a.$('#introopen').click(); await wait();
  assert.deepEqual(visible(a), ['v-intro']);
  a.close();
});

test('chapter list: every word has a German gloss', async () => {
  const a = await boot({sample: null, state: state({ch: 1, count: 1})});
  a.$('#where').click(); await wait();
  for (const d of a.$$('#chs details')) d.open = true;
  await wait(50);
  const words = a.$$('#chs .vo li');
  assert.ok(words.length > 280, words.length + ' words');
  const bare = words.filter(li => !li.lastElementChild.textContent.trim()).map(li => li.textContent);
  assert.deepEqual(bare, []);
  a.close();
});

// vocabulary trainer
async function trainer(st) {
  const a = await boot({sample: null, local: true, state: st});
  tab(a, 'words').click(); await wait();
  return a;
}
const vtAnswer = async (a, v) => { a.$('#vtin').value = v; a.$('#vtgo').click(); await wait(); };

test('vocabulary trainer: right, a form of the word, missing letters, wrong – and the five boxes', async () => {
  const a = await trainer(state({ch: 2, done: doneUpTo(1), read: {1: 1}, count: 20}));
  assert.match(a.text('.seg'), /Kapitel.*Alle fertigen Kapitel/);
  assert.equal(a.$('#vtch').value, '2');
  assert.match(a.text('.boxes'), /^\d+neu/);
  const ans = {gut: 'dobry', 'schlecht, böse': 'zły', 'groß': 'duży', klein: 'mały', neu: 'nowy', alt: 'stary', billig: 'tani', teuer: 'drogi', 'schön, hübsch': 'ładny', kalt: 'zimny'};
  // 1: right
  assert.equal(a.text('.vword'), 'gut');
  await vtAnswer(a, 'Dobry');
  assert.match(a.text('.vres'), /dobry\s*Dobrze\./i);
  assert.equal(a.st().vt.dobry.b, 2);
  assert.match(a.text('.lvl'), /kommt in 1 Tag wieder/);
  a.$('#vtnx').click(); await wait();
  // 2: a form of the word – asked again later, no box change
  assert.equal(a.text('.vword'), 'schlecht, böse');
  await vtAnswer(a, 'zła');
  assert.match(a.text('.vres'), /Fast\./);
  assert.match(a.text('.ref'), /Grundform/);
  assert.equal(a.st().vt['zły'], undefined);
  a.$('#vtnx').click(); await wait();
  // 3: missing Polish letters count as a mistake
  assert.equal(a.text('.vword'), 'groß');
  await vtAnswer(a, 'duzy');
  assert.match(a.text('.vres'), /Fast\./);
  assert.match(a.text('.ref'), /polnischen Buchstaben/);
  assert.equal(a.text('.vfix'), 'duży');
  assert.equal(a.st().vt['duży'].b, 1);
  a.$('#vtnx').click(); await wait();
  // 4: "Weiß ich nicht"
  a.$('#vtno').click(); await wait();
  assert.match(a.text('.vres'), /Popraw\./);
  assert.equal(a.text('.vfix'), 'mały');
  assert.match(a.text('.lvl'), /morgen/);
  a.$('#vtnx').click(); await wait();
  // the rest right
  let guard = 0;
  while (a.$('#vtin') && guard++ < 20) { await vtAnswer(a, ans[a.text('.vword')] || 'x'); a.$('#vtnx').click(); await wait(); }
  assert.match(a.text('#words .count'), /^\d+ \/ 1[0-3]$/);
  assert.ok(a.$('#vtmore'));
  assert.deepEqual(a.errors, []);
  a.close();
});

test('vocabulary trainer: "all finished chapters" mixes the words of finished chapters only', async () => {
  let a = await trainer(state({ch: 1, count: 1}));
  a.$('.seg [data-k="all"]').click(); await wait();
  assert.match(a.text('#words'), /Noch kein Kapitel fertig/);
  a.close();
  a = await trainer(state({ch: 3, done: doneUpTo(2), read: {1: 1, 2: 1}, count: 30}));
  a.$('.seg [data-k="all"]').click(); await wait();
  const seen = new Set();
  let guard = 0;
  while (a.$('#vtno') && guard++ < 25) { const m = a.text('.vcard .meta').match(/Kapitel (\d+)/); seen.add(+m[1]); a.$('#vtno').click(); await wait(); a.$('#vtnx').click(); await wait(); }
  assert.ok([...seen].every(n => n <= 2), [...seen].join());
  a.close();
});

const qi = (form, wrong, row, ch, de, pl) => ({k: form, form, wrong, row, ch, due: 999, tries: 0, s0: {de, pl, alts: [], focus: [[form, row]], ch}});
test('notebook grouped by rule; "Diese Regel jetzt üben" brings that rule first', async () => {
  const queue = [qi('Krakowie', 'Kraków', '8.4', 8, 'Ich bin in Krakau.', 'Jestem w Krakowie.'), qi('parku', 'parkie', '8.5', 8, 'Wir sind im Park.', 'Jesteśmy w parku.'),
    qi('Berlinie', 'Berlin', '8.4', 8, 'Ola ist in Berlin.', 'Ola jest w Berlinie.'), qi('mamą', 'mama', '7.3', 7, 'Ich spreche mit Mama.', 'Rozmawiam z mamą.')];
  const a = await boot({sample: null, local: true, state: state({ch: 9, done: doneUpTo(8), count: 120, queue})});
  tab(a, 'book').click(); await wait();
  const g = a.$$('#book .grp');
  assert.equal(g.length, 3);
  assert.match(g[0].textContent, /8\.4.*m\/n harter Stamm.*2/);
  assert.match(g[0].textContent, /Lautwechsel/);
  g[0].querySelector('[data-fr]').click(); await wait(100);
  assert.deepEqual(visible(a), ['v-story']);
  assert.match(a.text('.lab'), /Gezielt üben: 8\.4 m\/n harter Stamm/);
  assert.equal(a.st().focus.row, '8.4');
  a.close();
});

test('feedback names the case trigger (w → Lokativ, z → Instrumental …)', async () => {
  const done = doneUpTo(7); for (let i = 0; i < 8; i++) done['8.' + i] = 1;
  const a = await boot({sample: null, local: true, state: state({ch: 8, done, count: 100})});
  assert.match(a.text('.de'), /Wir sprechen über das Konzert/);
  await a.answer('Rozmawiamy o koncert.');
  assert.match(a.text('.errs'), /koncercie\s*o \(über\) → Lokativ/);
  a.close();
});

test('cheat sheet "Fälle" and the "Welcher Fall?" drill', async () => {
  const a = await boot({sample: null, local: true, state: state({ch: 8, done: doneUpTo(7), count: 100})});
  a.$('#menu').click(); a.$('#tblopen').click(); await wait();
  a.$('#tabs [data-n="0"]').click(); await wait();
  assert.match(a.text('#tblbody'), /Auslöser → Fall/);
  assert.match(a.text('#tblbody'), /książka → książce/);
  assert.match(a.$$('#tblbody tr.later').map(x => x.textContent).join(), /Dativ/, 'Dativ comes later (chapter 14)');
  a.$('#cdgo').click(); await wait();
  assert.deepEqual(visible(a), ['v-cases']);
  let right = 0, guard = 0;
  while (a.$('#cdin') && guard++ < 12) {
    const p = a.text('.de .gap') && a.$('.de [lang]').textContent, base = a.$('.ref b').textContent;
    a.$('#cdno').click(); await wait();
    const want = a.text('.fixd');
    assert.ok(want.startsWith(p + ' '), want + ' / ' + p);
    assert.ok(a.$('.errs .trg'), 'trigger shown');
    assert.ok(base);
    a.$('#cdnx').click(); await wait();
  }
  assert.match(a.text('#cdrill .count'), /^0 \/ 10$/);
  assert.ok(Object.keys(a.st().cstat).length >= 3, 'several triggers mixed: ' + Object.keys(a.st().cstat));
  assert.deepEqual(a.errors, []);
  a.close();
});

test('mistakes-only mode: only notebook items until it is empty or you leave', async () => {
  const queue = [qi('Krakowie', 'Kraków', '8.4', 8, 'Ich bin in Krakau.', 'Jestem w Krakowie.'), qi('parku', 'parkie', '8.5', 8, 'Wir sind im Park.', 'Jesteśmy w parku.')];
  let a = await boot({sample: null, local: true, state: state({ch: 9, done: doneUpTo(8), count: 120, queue})});
  tab(a, 'book').click(); await wait();
  a.$('#fonly').click(); await wait(100);
  assert.deepEqual(visible(a), ['v-story']);
  assert.match(a.text('.lab'), /Nur Fehler · noch 2 im Heft/);
  assert.ok(a.$('#fexit'));
  a.$('#fexit').click(); await wait(100);
  assert.equal(a.st().fonly, false);
  assert.match(a.text('.lab'), /Geschichte/);
  a.close();
  a = await boot({sample: null, local: true, state: state({ch: 9, done: doneUpTo(8), count: 120, queue, fonly: true})});
  const seen = [];
  for (let k = 0; k < 12 && a.$('#ans'); k++) {
    const lab = a.text('.lab'); seen.push(lab);
    if (!/Nur Fehler/.test(lab)) break;
    await a.answer(a.text('.de') === 'Ich bin in Krakau.' ? 'Jestem w Krakowie.' : a.text('.de') === 'Wir sind im Park.' ? 'Jesteśmy w parku.' : 'x'); await a.next(80);
  }
  assert.ok(seen.slice(0, -1).every(l => /Nur Fehler/.test(l)), seen.join(' | '));
  if (!a.st().queue.length) { assert.match(a.text('#sheet'), /Heft leer/); assert.match(a.text('.lab'), /Geschichte/); }
  a.close();
});
