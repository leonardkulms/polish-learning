// Long-run simulations against an unreliable mock Claude
// (5% garbage replies, bogus forms and rows, a share of "wrong" verdicts).
// They guard the balance of the scheduler, not individual features:
//  - realistic: 25% of answers judged wrong → the course must keep moving
//  - stress:    50% judged wrong → a full notebook shortens the story runs (2 sentences, then mistakes); nothing may break
const test = require('node:test');
const assert = require('node:assert/strict');
const {boot, wait, reply, kind, solutionFor} = require('./harness');

const N = +(process.env.SIM_N || 500);

async function simulate(t, errRate) {
  let seed = 7, calls = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sample = async p => {
    calls++; const g = rnd();
    if (g < 0.05) return reply('Sorry, I cannot do that.');
    switch (kind(p)) {
      case 'drill': return reply({items: [...p.matchAll(/^(\d)\. (\S+) – Form „([^“]+)“/gm)].map(m => ({n: +m[1], de: 'Satz ' + m[1] + ' heute.', pl: (g < .2 ? 'Zły ' : 'Dobrze, ') + m[3] + ' dziś.'}))});
      case 'review': { const ids = [...p.matchAll(/^(\d+\.\d+) /gm)].map(m => m[1]); return reply({items: [1, 2, 3].map(k => ({de: 'Wiederholung ' + k + ' jetzt.', pl: 'Tak, to jest dobre ' + k + '.', alts: [], focus: [['jest', ids[0] || '1.3']]}))}); }
      case 'repeat': { const f = (p.match(/Form „([^“]+)“/) || [])[1] || 'jest'; return reply({de: 'Neuer Satz für die Form.', pl: 'Tak, ' + f + ' teraz.', alts: [], focus: [[f, null]]}); }
      case 'why': return reply('Weil.');
      default: {
        const g = rnd(), ref = (p.match(/Musterlösung: „([^“]+)“/) || [])[1] || '', w = ref.split(/\s+/), x = w[Math.floor(g * w.length)] || 'jest';
        if (g < 1 - errRate) return reply({ok: true, corrected: ref, errors: []});
        return reply({ok: false, corrected: ref, errors: [{wrong: 'xx', right: g < .6 ? 'śniadanie (Akk.)' : x.replace(/[.,!?]/g, ''), rule: 'Regel.', row: g < .7 ? '99.9' : '5.1'}]});
      }
    }
  };
  const a = await boot({sample, seed: 3});
  const kinds = {}, seen = {};
  let stuck = 0, maxQ = 0, answered = 0;
  for (let k = 0; k < N; k++) {
    if (a.$('#rdgo')) { a.$('#rdgo').click(); await wait(5); continue; }
    if (!a.$('#ans')) { stuck++; break; }
    const kd = a.text('.lab').split('–')[0].split('·')[0].trim(); kinds[kd] = (kinds[kd] || 0) + 1;
    const de = a.text('.de'); seen[de] = (seen[de] || 0) + 1;
    const r = rnd();
    if (a.$('#wgo')) {                                   // free writing: real text, skip if the correction fails
      kinds.Schreiben = (kinds.Schreiben || 0) + 1;
      a.$('#ans').value = 'Jestem Leo. To jest mój kot.'; a.$('#wgo').click(); await wait(30);
      if (!a.$('#nx')) { a.$('#wskip').click(); await wait(5); continue; }
    } else if (r < .1) a.$('#sol').click();
    else { a.$('#ans').value = r < .6 ? 'x y z' : 'Tak.'; a.$('#go').click(); }
    await wait(15);
    if (!a.$('#nx')) { await wait(50); if (!a.$('#nx')) { stuck++; t.diagnostic('stuck on: ' + a.text('.lab') + ' | ' + a.text('#msg') + ' | buttons: ' + a.$$('button').map(b => b.id || b.textContent).join(',')); break; } }
    answered++;
    maxQ = Math.max(maxQ, a.st().queue.length);
    a.$('#nx').click(); await wait(5);
  }
  const S = a.st(), top = Object.entries(seen).sort((x, y) => y[1] - x[1]).slice(0, 5);
  const kb = JSON.stringify(S).length / 1024;
  t.diagnostic(`kinds ${JSON.stringify(kinds)}`);
  t.diagnostic(`chapter ${S.ch} | notebook ${S.queue.length} (max ${maxQ}) | mastered ${S.mastered} | Claude calls ${calls} | state ${kb.toFixed(1)} KB`);
  t.diagnostic(`most repeated prompts ${JSON.stringify(top)}`);

  a.close();
  return {S, kinds, top, maxQ, stuck, answered, kb, errors: a.errors};
}

function robust(r, maxNotebook = 20) {
  assert.deepEqual(r.errors, [], 'no uncaught JS errors');
  assert.equal(r.stuck, 0, 'never stuck without a next button');
  assert.ok(r.answered > N * 0.9, 'answered ' + r.answered);
  assert.ok(r.maxQ <= maxNotebook, 'notebook stays bounded (max ' + r.maxQ + ')');
  assert.equal(r.S.queue.filter(q => q.row && !/^\d+\.\d+$/.test(q.row)).length, 0, 'no bogus rows');
  assert.equal(r.S.queue.filter(q => /śniadanie|\(/.test(q.form)).length, 0, 'no bogus forms');
  assert.ok(r.kb < 100, 'state stays small (' + r.kb.toFixed(1) + ' KB)');
}

test(`simulation, realistic: ${N} answers, 25% judged wrong`, {timeout: 120000}, async t => {
  const r = await simulate(t, 0.25);
  robust(r, 30);   // the story never waits for the notebook, so it may peak higher before it shrinks again
  const total = Object.values(r.kinds).reduce((x, y) => x + y, 0), share = (r.kinds.Wiederholung || 0) / total;
  assert.ok(share < 0.6, 'repeats are ' + Math.round(share * 100) + '% of items');
  assert.ok(r.S.ch >= 6, 'course keeps moving (chapter ' + r.S.ch + ')');
  const vt = r.kinds['Verb-Training'] || 0, tat = r.kinds['Echter Satz aus Tatoeba'] || 0;
  // drills arrive asynchronously, so how the rotating slot splits between them and Tatoeba depends on timing – check the slot as a whole
  assert.ok(vt >= 3 && vt + tat > 20, `rhythm slots get their share (Verb-Training ${vt}, Tatoeba ${tat})`);
  assert.ok(r.top[0][1] <= 30, 'no prompt dominates: ' + JSON.stringify(r.top[0]));
});

test(`simulation, stress: ${N} answers, 50% judged wrong`, {timeout: 120000}, async t => {
  // background prefetch timing differs between machines, so the peak varies a little (17 locally, 22 on CI)
  robust(await simulate(t, 0.5), 35);   // half of all answers wrong: shorter story runs keep it near 2×BACKLOG (peak varies with prefetch timing)
});

// Local build: no Claude at all. Every item comes from the course or Tatoeba, so the learner
// answers with the real solution 70% of the time and with a typo (lost diacritics / ending) otherwise.
test(`simulation, local build: ${N} answers, no Claude`, {timeout: 120000}, async t => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const a = await boot({local: true, sample: null, seed: 5});
  const kinds = {}, seen = {};
  let stuck = 0, maxQ = 0, answered = 0, unknown = 0;
  for (let k = 0; k < N; k++) {
    if (a.$('#rdgo')) { a.$('#rdgo').click(); await wait(5); continue; }
    if (!a.$('#ans') || a.$('#wgo')) { stuck++; t.diagnostic('stuck on: ' + a.text('.lab')); break; }
    const kd = a.text('.lab').split('–')[0].split('·')[0].trim(); kinds[kd] = (kinds[kd] || 0) + 1;
    const de = a.text('.de').replace(/^\S+: /, ''); seen[de] = (seen[de] || 0) + 1;   // story lines carry the speaker
    const sol = solutionFor(de), r = rnd();
    if (!sol) unknown++;
    if (r < .05 || !sol) a.$('#sol').click();
    else { a.$('#ans').value = r < .75 ? sol : sol.replace(/[ąę]/, m => m === 'ą' ? 'a' : 'e').replace(/(\w)(\W*)$/, '$1y$2'); a.$('#go').click(); }
    await wait(10);
    if (!a.$('#nx')) { stuck++; t.diagnostic('no next on: ' + a.text('.lab')); break; }
    answered++; maxQ = Math.max(maxQ, a.st().queue.length);
    a.$('#nx').click(); await wait(5);
  }
  const S = a.st(), top = Object.entries(seen).sort((x, y) => y[1] - x[1]).slice(0, 5), kb = JSON.stringify(S).length / 1024;
  t.diagnostic(`kinds ${JSON.stringify(kinds)}`);
  t.diagnostic(`chapter ${S.ch} | notebook ${S.queue.length} (max ${maxQ}) | mastered ${S.mastered} | correct ${S.correct}/${S.count} | items without known solution ${unknown}`);
  t.diagnostic(`most repeated prompts ${JSON.stringify(top)}`);
  robust({S, maxQ, stuck, answered, kb, errors: a.errors});
  assert.equal(unknown, 0, 'every local item comes from the course or Tatoeba');
  assert.ok(S.ch >= 6, 'course keeps moving (chapter ' + S.ch + ')');
  assert.ok((kinds['Verb-Training'] || 0) >= 1 && (kinds['Verb-Training'] || 0) + (kinds['Echter Satz aus Tatoeba'] || 0) >= 8, 'local Verb-Training and Tatoeba run (a full notebook gets the practice slots first)');
  assert.ok(top[0][1] <= 25, 'no prompt dominates: ' + JSON.stringify(top[0]));
  a.close();
});
