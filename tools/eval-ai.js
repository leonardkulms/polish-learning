#!/usr/bin/env node
// Compare OpenRouter models on the narrow check in tools/ai-check.js, using tools/ai-cases.json.
//
//   node tools/eval-ai.js --list                         current free models (no key needed)
//   OPENROUTER_API_KEY=sk-or-… node tools/eval-ai.js --models a/b:free,c/d:free [--n 20] [--yes]
//
// Free accounts get 50 requests per day for :free models (1,000 after buying $10 of credits once),
// 20 per minute. Every case is one request per model, so mind the budget; --n takes a balanced subset.
// Writes eval-ai-report.json next to where you run it – send that file back for analysis.
const fs = require('fs');
const path = require('path');
const {messages, parse} = require('./ai-check.js');
const load = require('./course.js');

const API = 'https://openrouter.ai/api/v1';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s || '').toLowerCase().replace(/[.,!?;:„"“”()…–—]/g, ' ').replace(/\s+/g, ' ').trim();

function cases() {
  const {C} = load();
  const ref = new Map(); C.forEach(c => c.s.forEach(s => ref.set(s[0], {pl: s[1], alts: s[2]})));
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'ai-cases.json'), 'utf8')).cases.map((c, i) => {
    const r = ref.get(c.de); if (!r) throw new Error('not a course sentence: ' + c.de);
    return {i, ...c, pl: r.pl, alts: r.alts};
  });
}
// Balanced subset: alternate correct alternatives and mistakes.
function subset(all, n) {
  if (!n || n >= all.length) return all;
  const a = all.filter(c => c.ok), b = all.filter(c => !c.ok), out = [];
  for (let k = 0; out.length < n && (a[k] || b[k]); k++) { if (a[k]) out.push(a[k]); if (b[k] && out.length < n) out.push(b[k]); }
  return out;
}

async function listFree(fetchImpl = fetch) {
  const r = await fetchImpl(API + '/models');
  const d = (await r.json()).data || [];
  return d.filter(m => m.id.endsWith(':free') || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0))
    .filter(m => !m.architecture || (m.architecture.output_modalities || ['text']).includes('text'))
    .map(m => ({id: m.id, ctx: m.context_length, name: m.name}));
}

async function ask(model, c, key, fetchImpl = fetch) {
  const t0 = Date.now();
  const r = await fetchImpl(API + '/chat/completions', {
    method: 'POST',
    headers: {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'X-Title': 'Pisz Popraw Powtorz eval'},
    body: JSON.stringify({model, messages: messages(c), temperature: 0, max_tokens: 800}),
  });
  const ms = Date.now() - t0;
  const body = await r.json().catch(() => ({}));
  if (!r.ok) return {ms, error: `${r.status} ${(body.error && body.error.message) || ''}`.trim()};
  const text = body.choices && body.choices[0] && body.choices[0].message ? body.choices[0].message.content : '';
  return {ms, text, verdict: parse(text), provider: body.provider || ''};
}

function score(rows) {
  const done = rows.filter(r => !r.error), bad = rows.filter(r => r.error);
  const parsed = done.filter(r => r.verdict);
  const right = parsed.filter(r => r.verdict.ok === r.case.ok);
  const falseAccept = parsed.filter(r => !r.case.ok && r.verdict.ok);
  const falseReject = parsed.filter(r => r.case.ok && !r.verdict.ok);
  const fixHit = parsed.filter(r => !r.case.ok && !r.verdict.ok && norm(r.verdict.right).split(' ').includes(norm(r.case.right).split(' ')[0]));
  const errs = rows.filter(r => !r.case.ok).length;
  const ms = done.map(r => r.ms).sort((a, b) => a - b);
  return {
    asked: rows.length, failed: bad.length, unparsable: done.length - parsed.length,
    accuracy: parsed.length ? right.length / rows.length : 0,
    falseAccept: falseAccept.length, falseReject: falseReject.length,
    rightWordFound: errs ? fixHit.length / errs : 0,
    medianMs: ms.length ? ms[Math.floor(ms.length / 2)] : null,
    falseAccepts: falseAccept.map(r => r.case.answer), falseRejects: falseReject.map(r => r.case.answer),
    httpErrors: [...new Set(bad.map(r => r.error))].slice(0, 3),
  };
}

async function run({models, n, key, fetchImpl = fetch, delay = 3200, log = console.log}) {
  const set = subset(cases(), n), report = {date: new Date().toISOString(), cases: set.length, models: {}};
  for (const model of models) {
    log(`\n${model}`);
    const rows = [];
    for (const c of set) {
      const res = await ask(model, c, key, fetchImpl);
      rows.push({case: c, ...res});
      const mark = res.error ? '!' : !res.verdict ? '?' : res.verdict.ok === c.ok ? '✓' : '✗';
      log(`  ${mark} ${c.ok ? 'richtig' : 'Fehler '}  ${c.answer}${res.verdict && !res.verdict.ok ? `  → ${res.verdict.wrong} → ${res.verdict.right}` : ''}${res.error ? '  ' + res.error : ''}`);
      if (/^429/.test(res.error || '')) { log('  Tageslimit/Rate-Limit erreicht – Modell abgebrochen.'); break; }
      await sleep(delay);
    }
    report.models[model] = {score: score(rows), rows: rows.map(r => ({answer: r.case.answer, expected: r.case.ok, expectedRight: r.case.right, verdict: r.verdict, text: r.text, ms: r.ms, error: r.error, provider: r.provider}))};
  }
  return report;
}

function table(report) {
  const pct = x => Math.round(x * 100) + '%';
  const lines = ['', 'Modell | Treffer | Fehler durchgelassen | Richtiges abgelehnt | Korrektur gefunden | Median | kaputt'];
  for (const [m, {score: s}] of Object.entries(report.models))
    lines.push(`${m} | ${pct(s.accuracy)} | ${s.falseAccept} | ${s.falseReject} | ${pct(s.rightWordFound)} | ${s.medianMs ? (s.medianMs / 1000).toFixed(1) + ' s' : '–'} | ${s.failed + s.unparsable}`);
  return lines.join('\n');
}

async function main() {
  if (arg('list')) {
    const free = await listFree();
    console.log(free.map(m => `${m.id}  (${m.ctx || '?'} Tokens)  ${m.name}`).join('\n') || 'keine Gratis-Modelle gefunden');
    console.log(`\n${free.length} Gratis-Modelle. Beispiel:\n  OPENROUTER_API_KEY=… node tools/eval-ai.js --models ${free.slice(0, 2).map(m => m.id).join(',')} --n 24`);
    return;
  }
  const key = process.env.OPENROUTER_API_KEY;
  const models = String(arg('models', '')).split(',').map(s => s.trim()).filter(Boolean);
  if (!key || !models.length) { console.error('Nutzung: OPENROUTER_API_KEY=… node tools/eval-ai.js --models id1,id2 [--n 24] [--yes]\nModelle anzeigen: node tools/eval-ai.js --list'); process.exit(1); }
  const n = +arg('n', 0) || 0, count = subset(cases(), n).length * models.length;
  if (count > 45 && !arg('yes')) {
    console.error(`Das wären ${count} Anfragen. Gratis-Konten haben 50 pro Tag (1.000 nach einmalig 10 $ Guthaben).\nWeniger Fälle mit --n, weniger Modelle, oder bestätigen mit --yes.`);
    process.exit(1);
  }
  const report = await run({models, n, key});
  console.log(table(report));
  fs.writeFileSync('eval-ai-report.json', JSON.stringify(report, null, 1));
  console.log('\nBericht: eval-ai-report.json');
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = {cases, subset, score, run, table, listFree};
