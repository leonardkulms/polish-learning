// Shared test harness: boots index.html in jsdom with a mocked Claude,
// mocked speech synthesis, a seeded Math.random and a preset progress state.
const {JSDOM, VirtualConsole} = require('jsdom');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const KEY = 'pisz-popraw-powtorz-v1';
const MODEL = 'claude-haiku-5-5';

// Day number as the app computes it (local midnight).
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const wait = (ms = 80) => new Promise(r => setTimeout(r, ms));

// Mark sentences 0..n-1 of chapters 1..upTo as done.
function doneUpTo(upTo, n = 13) {
  const d = {};
  for (let c = 1; c <= upTo; c++) for (let i = 0; i < n; i++) d[c + '.' + i] = 1;
  return d;
}

// Minimal valid progress state; override any field.
function state(over = {}) {
  return Object.assign({v: 1, sv: 4, ch: 1, done: {}, queue: [], mastered: 0, count: 0, correct: 0, ts: 1,
    seen: {}, read: {}, mem: {}, day: today(), today: 0}, over);
}

// Wrap a JS object or string the way window.claude's sample() resolves.
const reply = o => ({text: typeof o === 'string' ? o : JSON.stringify(o), modelTierApplied: 'quick', modelApplied: MODEL});

// Prompt classifiers – keep in sync with the prompts in index.html.
const kind = p =>
  p.includes('Konjugationsübungen') ? 'drill' :
  p.includes('gemischte') ? 'review' :
  p.includes('falsch geschrieben') ? 'repeat' :
  p.includes('freien Text') ? 'write' :
  p.includes('WARUM') ? 'why' :
  p.includes('korrigierst') ? 'grade' : 'other';

// Default mock: grading always says "correct", generators return plausible items.
function defaultSample(p) {
  switch (kind(p)) {
    case 'drill': {
      const L = [...p.matchAll(/^(\d)\. (\S+) – Form „([^“]+)“/gm)];
      return reply({items: L.map(m => ({n: +m[1], de: 'Drill ' + m[3] + '.', pl: 'Tak, ' + m[3] + ' teraz.'}))});
    }
    case 'review': return reply({items: [1, 2, 3].map(k => ({de: 'Review ' + k + '.', pl: 'Jestem tutaj ' + k + '.', alts: [], focus: [['jestem', '1.1']]}))});
    case 'repeat': {
      const f = (p.match(/Form „([^“]+)“/) || [])[1] || 'jest';
      return reply({de: 'Neuer Satz.', pl: 'Tak, ' + f + ' teraz.', alts: [], focus: [[f, null]]});
    }
    case 'why': return reply('Weil.');
    default: return reply({ok: true, corrected: 'x', errors: []});
  }
}

/**
 * Boot the app.
 * opts.state   – progress object written to localStorage before load (omit for a fresh user)
 * opts.sample  – async (prompt, options) => reply(...)   (null: no Claude available)
 * opts.local   – static build mode (window.PISZ_LOCAL): no Claude, local storage only
 * opts.seed    – Math.random seed (default 1)
 * opts.visual  – pretendToBeVisual (needed for getComputedStyle checks)
 * opts.settle  – ms to wait after load (default 300)
 * opts.url     – page address (e.g. with ?design=c)
 * opts.storage – extra localStorage entries
 */
async function boot(opts = {}) {
  const prompts = [], errors = [], spoken = [];
  const sample = opts.sample === undefined ? defaultSample : opts.sample;
  let seed = opts.seed || 1, closed = false;
  // Uncaught script errors land here; errors during teardown are ignored.
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!closed) errors.push(String(e.message)); });
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously', url: opts.url || 'https://x.test/', pretendToBeVisual: !!opts.visual, virtualConsole: vc,
    beforeParse(w) {
      if (opts.local) w.PISZ_LOCAL = true;
      w.Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      w.matchMedia = () => ({matches: false});
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.fetch = u => Promise.resolve({ok: true, json: () => Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT, u), 'utf8')))});
      w.speechSynthesis = {getVoices: () => [{lang: 'pl-PL', name: 'Zosia'}], speak(u) { spoken.push({text: u.text, rate: u.rate}); }, cancel() {}};
      w.SpeechSynthesisUtterance = function (x) { this.text = x; };
      if (sample) w.claude = {use: async n => n === 'sample' ? async (p, o) => { prompts.push({p, o, kind: kind(p)}); return sample(p, o); } : null};
      if (opts.state) w.localStorage.setItem(KEY, JSON.stringify(opts.state));
      for (const [k, v] of Object.entries(opts.storage || {})) w.localStorage.setItem(k, v);
    }
  });
  await wait(opts.settle ?? 300);
  const w = dom.window, doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => [...doc.querySelectorAll(s)];
  const text = s => ($(s) || {}).textContent || '';
  const st = () => JSON.parse(w.localStorage.getItem(KEY));
  // Answer the current exercise and wait for the verdict.
  async function answer(v, ms = 100) { $('#ans').value = v; $('#go').click(); await wait(ms); }
  async function next(ms = 80) { $('#nx').click(); await wait(ms); }
  return {dom, w, $, $$, text, st, answer, next, prompts, errors, spoken, close: () => { closed = true; w.close(); }};
}

// Course data straight from index.html (shared with tools/).
const courseData = () => require('../tools/course.js')();

// Reference Polish for a German prompt from the course or Tatoeba (null for generated items).
let SOL = null;
function solutionFor(de) {
  if (!SOL) {
    SOL = new Map();
    courseData().C.forEach(c => c.s.forEach(x => SOL.set(x[0], x[1])));
    JSON.parse(fs.readFileSync(path.join(ROOT, 'tat.json'), 'utf8')).forEach(t => SOL.has(t[1]) || SOL.set(t[1], t[2]));
  }
  return SOL.get(de) ?? null;
}

module.exports = {solutionFor, boot, state, doneUpTo, today, wait, reply, kind, defaultSample, courseData, ROOT, KEY, MODEL};
