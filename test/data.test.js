// Static checks on the course content and the generated data files.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {courseData, ROOT} = require('./harness');

const {C, GL, RQ, WT, CN, ROWS} = courseData();
const lex = JSON.parse(fs.readFileSync(path.join(ROOT, 'lex.json'), 'utf8'));
const tat = JSON.parse(fs.readFileSync(path.join(ROOT, 'tat.json'), 'utf8'));

test('22 chapters, numbered 1..22 in order', () => {
  assert.equal(C.length, 22);
  C.forEach((c, i) => assert.equal(c.n, i + 1));
});

test('grammar row ids are unique and prefixed with their chapter', () => {
  const ids = C.flatMap(c => c.tb.map(r => r[0]));
  assert.equal(new Set(ids).size, ids.length, 'duplicate row id');
  C.forEach(c => c.tb.forEach(([id, label, forms, rule]) => {
    assert.match(id, new RegExp('^' + c.n + '\\.\\d+$'));
    assert.ok(label && forms && rule, 'row ' + id + ' incomplete');
  }));
});

test('every sentence: German, Polish, alts array, focus forms present in the Polish', () => {
  for (const c of C) {
    assert.ok(c.s.length >= 10, 'chapter ' + c.n + ' has only ' + c.s.length + ' sentences');
    for (const [de, pl, alts, focus] of c.s) {
      assert.ok(de && pl, 'empty sentence in chapter ' + c.n);
      assert.ok(Array.isArray(alts));
      for (const [form, row] of focus) {
        assert.ok(pl.toLowerCase().includes(form.toLowerCase()), `ch${c.n}: "${form}" not in "${pl}"`);
        assert.ok(ROWS[row], `ch${c.n}: unknown row ${row}`);
        assert.ok(ROWS[row].ch <= c.n, `ch${c.n}: "${pl}" uses row ${row} from a later chapter`);
      }
    }
  }
});

test('every chapter has a reading text, comprehension questions, writing task and contrast notes', () => {
  for (const c of C) {
    assert.ok(c.rd && c.rd.length >= 4, 'reading text ch' + c.n);
    c.rd.forEach(([pl, de]) => assert.ok(pl && de));
    const qs = RQ[c.n];
    assert.ok(qs && qs.length >= 2, 'questions ch' + c.n);
    qs.forEach(([q, opts, ok]) => { assert.ok(q); assert.ok(ok >= 0 && ok < opts.length); });
    assert.ok(WT[c.n], 'writing task ch' + c.n);
    assert.ok(CN[c.n] && CN[c.n].length, 'contrast notes ch' + c.n);
  }
});

test('every word in the reading texts can be glossed', () => {
  // same lookup as glossFor() in index.html: form → lemma → gloss, case-insensitive
  const GLK = {}; for (const k in GL) GLK[k.toLowerCase()] = k;
  const has = l => GL[l] !== undefined || GLK[l.toLowerCase()] !== undefined;
  const missing = new Set();
  for (const c of C) for (const [pl] of c.rd)
    for (const raw of pl.split(/[\s,.!?;:„“"–()]+/).filter(Boolean)) {
      const w = raw.replace(/^-|-$/g, '');
      if (!w || /^\d+$/.test(w)) continue;
      const idx = lex.F[w.toLowerCase()] || [];
      const ok = idx.some(i => has(lex.L[i][0])) || has(w);
      if (!ok) missing.add(w);
    }
  assert.deepEqual([...missing], [], 'no gloss for: ' + [...missing].join(', '));
});

test('lex.json: lemma list and form index are consistent', () => {
  assert.ok(lex.L.length > 300);
  for (const [lemma, ch, table] of lex.L) {
    assert.ok(lemma);
    assert.ok(ch >= 1 && ch <= 22, lemma + ' chapter ' + ch);
    if (table) assert.ok(table.t, lemma + ' table has no type');   // uninflected words (a, i, tu…) have none
  }
  for (const [form, idx] of Object.entries(lex.F))
    for (const i of idx) assert.ok(lex.L[i], form + ' points to missing lemma ' + i);
  // composed past forms must be indexed (SGJP splits them: napisał + em)
  for (const f of ['napisałem', 'byłam', 'czytaliśmy']) assert.ok(lex.F[f], f + ' missing');
});

test('tat.json: chapter-tagged Tatoeba pairs with ids', () => {
  assert.ok(tat.length > 2000);
  const ids = new Set();
  for (const [ch, de, pl, alts, id] of tat) {
    assert.ok(ch >= 1 && ch <= 22);
    assert.ok(de && pl && Array.isArray(alts));
    assert.ok(Number.isInteger(id));
    ids.add(id);
  }
  assert.equal(ids.size, tat.length, 'duplicate Tatoeba id');
  for (let c = 1; c <= 8; c++) assert.ok(tat.some(t => t[0] === c), 'no Tatoeba sentence for chapter ' + c);
});

test('kapitel.html is up to date with the course and glosses every word', () => {
  const tmp = path.join(require('os').tmpdir(), 'kapitel-' + process.pid + '.html');
  require('child_process').execFileSync('node', [path.join(ROOT, 'tools/overview.js'), tmp], {stdio: 'pipe'});  // throws if a word has no gloss
  const fresh = fs.readFileSync(tmp, 'utf8'); fs.rmSync(tmp);
  assert.ok(fresh === fs.readFileSync(path.join(ROOT, 'kapitel.html'), 'utf8'), 'kapitel.html is stale – run node tools/overview.js');
  for (const c of C) {
    assert.ok(fresh.includes(`id="k${c.n}"`), 'section for chapter ' + c.n);
    for (const [id] of c.tb) assert.ok(fresh.includes(`<span class="id">${id}</span>`), 'row ' + id);
  }
});
