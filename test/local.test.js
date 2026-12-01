// The static, AI-free build (window.PISZ_LOCAL): no Claude, local checking, privacy notice, backup.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {execFileSync} = require('child_process');
const {boot, state, doneUpTo, wait, courseData, solutionFor, ROOT, KEY} = require('./harness');

const {C} = courseData();
// Boot on a given course sentence (chapter ch, index i) in local mode.
async function at(pl) {
  for (const c of C) for (let i = 0; i < c.s.length; i++) if (c.s[i][1] === pl) {
    const done = doneUpTo(c.n - 1); for (let k = 0; k < i; k++) done[c.n + '.' + k] = 1;
    const a = await boot({local: true, sample: null, settle: 200, state: state({ch: c.n, done, count: 90})});
    assert.equal(a.text('.de').replace(/^\S+: /, ''), c.s[i][0]);   // story lines carry the speaker
    return a;
  }
  throw new Error('not in course: ' + pl);
}
const errs = a => a.$$('.errs li').map(x => x.textContent);

test('never calls Claude, even when window.claude exists', async () => {
  const a = await boot({local: true, state: state({ch: 5, done: doneUpTo(4), read: {5: 1}, count: 50})});
  await a.answer('Piję kawa.', 300);
  assert.match(a.text('#msg'), /Geprüft von: lokal/);
  assert.equal(a.$('#why'), null, 'no "Warum?" without Claude');
  assert.match(a.text('#mode'), /lokal im Browser/);
  await a.next(300);
  assert.equal(a.prompts.length, 0);
  assert.deepEqual(a.errors, []);
  a.close();
});

test('privacy notice is shown in the local build only', async () => {
  const a = await boot({local: true, sample: null});
  assert.equal(a.$('#priv').hidden, false);
  assert.match(a.text('#priv'), /Deine Daten bleiben auf diesem Gerät/);
  assert.match(a.text('#priv'), /keinen Server, kein Konto, keine Cookies, kein Tracking und keine KI/);
  assert.match(a.text('#introlocal'), /Alles bleibt lokal/);
  assert.equal(a.$('#introlocal').hidden, false);
  assert.equal(a.$('#reset').closest('.set').hidden, true, 'replaced by "Alle Daten löschen"');
  a.close();
  const b = await boot({sample: null});
  assert.equal(b.$('#priv').hidden, true, 'not in the Claude artifact');
  b.close();
});

test('local feedback: diacritics, wrong form with case, other word, missing word', async () => {
  let a = await at('Piję kawę bez mleka, ale nie bez kawy!');
  await a.answer('Pije kawe bez mleka, ale nie bez kawy!');
  let e = errs(a);
  assert.ok(e.some(x => /^pije → piję.*falsche Form – hier: ich-Form, Präsens \(ę statt e\)/i.test(x)), e.join('\n'));
  assert.ok(e.some(x => /^kawe → kawę.*Polnische Buchstaben: ę statt e/.test(x)), e.join('\n'));
  a.close();

  a = await at('A ja piję kawę z mlekiem.');
  await a.answer('A ja piję kawę z mleko.');
  e = errs(a);
  assert.ok(e.some(x => /^mleko → mlekiem.*hier: Instrumental Singular/.test(x)), e.join('\n'));
  assert.deepEqual(a.st().queue.map(q => q.form), ['mlekiem']);
  a.close();

  a = await at('Caro pije herbatę z cytryną.');
  await a.answer('Caro pije kawę cytryną.');
  e = errs(a);
  assert.ok(e.some(x => /kawę → herbatę.*Anderes Wort: hier „herbatę“ \(Tee\)/.test(x)), e.join('\n'));
  assert.ok(e.some(x => /fehlt: z cytryną.*z = „mit“/.test(x)), e.join('\n'));
  a.close();

  a = await at('Lubisz mojego psa?');
  await a.answer('Lubisz mój pies?');
  e = errs(a);
  assert.ok(e.some(x => /mój → mojego.*hier: Akkusativ maskulin/.test(x)), e.join('\n'));
  assert.ok(e.some(x => /pies → psa.*hier: Akkusativ Singular/.test(x)), e.join('\n'));
  a.close();
});

test('local check accepts word order and dropped pronouns, not words moved between clauses; "War richtig" overrides', async () => {
  let a = await at('Ola mieszka w Warszawie, ale dzisiaj jest w Krakowie.');
  await a.answer('Ola mieszka w Warszawie, ale jest dzisiaj w Krakowie.');
  assert.match(a.text('.verdict'), /Dobrze/);
  a.close();
  a = await at('Lubię psy, ale Caro lubi koty.');
  await a.answer('Lubię koty, ale Caro lubi psy.');
  assert.match(a.text('.verdict'), /Popraw/, 'meaning swapped between clauses');
  a.close();
  a = await at('Ola mieszka w Warszawie, ale dzisiaj jest w Krakowie.');
  await a.answer('Ola żyje w Warszawie, ale dzisiaj jest w Krakowie.');
  assert.match(a.text('.verdict'), /Popraw/);
  assert.match(a.$$('.ref').map(x => x.textContent).join(' '), /War richtig/);
  a.$('#appeal').click(); await wait();
  assert.match(a.text('.verdict'), /Dobrze/);
  assert.equal(a.st().queue.length, 0);
  a.close();
});

test('Verb-Training works without Claude, from real sentences with the target form', async () => {
  // three story sentences done in a row: the next answer completes the run, then a practice round starts with Verb-Training
  const done = doneUpTo(5, 13); for (let i = 0; i < 3; i++) done['6.' + i] = 1;
  const a = await boot({local: true, sample: null, state: state({ch: 6, done, read: {}, count: 60, run: 3, blk: 0})});
  await a.answer(solutionFor(a.text('.de').replace(/^\S+: /, '')));
  await a.next();
  assert.match(a.text('.lab'), /^Verb-Training/);
  const de = a.text('.de'), pl = solutionFor(de);
  assert.ok(pl, 'drill sentence comes from Tatoeba or a played story line: ' + de);
  await a.answer(pl);
  assert.match(a.text('.verdict'), /Dobrze/);
  a.close();
});

test('backup: load progress from a file, then delete everything', async () => {
  const a = await boot({local: true, sample: null});
  const saved = state({ch: 7, done: doneUpTo(6), read: {7: 1}, count: 77, correct: 60,
    queue: [{k: 'x', form: 'kawę', wrong: 'kawa', row: '5.1', ch: 5, due: 99, tries: 0, s0: {de: 'Ich trinke Kaffee.', pl: 'Piję kawę.', alts: [], focus: [], ch: 5}}]});
  const inp = a.$('#impf');
  Object.defineProperty(inp, 'files', {value: [new a.w.File([JSON.stringify(saved)], 'p.json', {type: 'application/json'})], configurable: true});
  inp.dispatchEvent(new a.w.Event('change')); await wait(150);
  assert.match(a.text('#privmsg'), /Geladen: Kapitel 7, 77 Sätze, 1 offene Fehler/);
  assert.equal(a.st().ch, 7);
  assert.match(a.text('.lab'), /Kapitel 7/);

  Object.defineProperty(inp, 'files', {value: [new a.w.File(['{"hello":1}'], 'x.json')], configurable: true});
  inp.dispatchEvent(new a.w.Event('change')); await wait(100);
  assert.match(a.text('#privmsg'), /keine Fortschrittsdatei/);
  assert.equal(a.st().ch, 7, 'bad file changes nothing');

  a.w.localStorage.setItem('pisz-sound', 'off');
  a.$('#wipe').click();
  assert.match(a.text('#wipe'), /Nochmal tippen/);
  a.$('#wipe').click(); await wait();
  assert.equal(a.w.localStorage.getItem(KEY), null);
  assert.equal(a.w.localStorage.getItem('pisz-sound'), null);
  assert.match(a.text('#privmsg'), /Alles gelöscht/);
  assert.match(a.text('.lab'), /Kapitel 1/);
  a.close();
});

test('site build: local flag, self-hosted fonts, no third-party URLs', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  execFileSync('node', [path.join(ROOT, 'tools/site.js'), out], {stdio: 'pipe'});
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /window\.PISZ_LOCAL=true/);
  assert.match(html, /href="fonts\/fonts\.css"/);
  const urls = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(urls.filter(u => !u.startsWith('https://tatoeba.org')), [], 'only Tatoeba credit links');
  assert.ok(!/fonts\.g(oogleapis|static)\.com/.test(html));
  const css = fs.readFileSync(path.join(out, 'fonts/fonts.css'), 'utf8');
  for (const f of css.matchAll(/url\(\.\/([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(out, 'fonts', f[1])), f[1]);
  for (const f of ['lex.json', 'tat.json', '.nojekyll', 'about.html', 'kapitel.html']) assert.ok(fs.existsSync(path.join(out, f)), f);
  for (const f of ['about.html', 'kapitel.html']) assert.match(fs.readFileSync(path.join(out, f), 'utf8'), /http-equiv="refresh" content="0; url=\.\/"/, f + ' forwards to the app');
  for (const fam of ['Bricolage Grotesque', 'JetBrains Mono', 'DM Sans', 'DM Mono', 'Caveat']) assert.match(css, new RegExp(`font-family: '${fam}'`), fam);
  fs.rmSync(out, {recursive: true, force: true});
});

test('tu/tutaj, dziś/dzisiaj, czasem/czasami are interchangeable in the local check', async () => {
  let a = await at('Nie znam tu nikogo.');
  await a.answer('Nie znam tutaj nikogo.');
  assert.match(a.text('.verdict'), /Dobrze/);
  a.close();
  a = await at('Dzisiaj mamy chleb i ser.');
  await a.answer('Dziś mamy chleb i ser.');
  assert.match(a.text('.verdict'), /Dobrze/);
  a.close();
});
