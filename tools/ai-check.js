// The narrow AI task for the static site: "is this answer also correct, and if not, which word?"
// Only asked when the local checker rejects an answer; explanations still come from the local tables.
// Shared by tools/eval-ai.js and (later) the proxy, so the evaluation tests exactly what ships.

const SYSTEM = 'You check German→Polish translations written by a beginner learning Polish. Reply with JSON only, no other text.';

function messages({de, pl, alts = [], answer}) {
  const user = [
    `German sentence: "${de}"`,
    `Reference translation: "${pl}"` + (alts.length ? ` (also accepted: ${alts.map(a => `"${a}"`).join(', ')})` : ''),
    `Learner's answer: "${answer}"`,
    '',
    'Is the learner\'s answer a correct, natural Polish translation with the same meaning?',
    '- Accept other correct word choices, word order, dropped subject pronouns and either gender for "ich/du".',
    '- German "Sie" may mean she, they or formal you (pan/pani) unless the sentence says which.',
    '- Ignore capitalisation and punctuation.',
    '- After chcieć both accusative (chcesz mleko) and partitive genitive (chcesz mleka) are correct.',
    '- Missing or wrong Polish letters (ą ć ę ł ń ó ś ź ż) are mistakes.',
    '- Grammar mistakes (case, gender, number, person, tense, aspect, wrong verb) are mistakes.',
    '',
    'Answer with JSON: {"ok": true} if correct, otherwise {"ok": false, "wrong": "<the learner\'s first wrong word>", "right": "<the correct word or words>"}',
  ].join('\n');
  return [{role: 'system', content: SYSTEM}, {role: 'user', content: user}];
}

// Tolerant parsing: strips reasoning blocks and code fences, takes the last JSON object with "ok".
function parse(text) {
  const t = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const objs = t.match(/\{[^{}]*\}/g) || [];
  for (const o of objs.reverse()) {
    try {
      const j = JSON.parse(o);
      if (typeof j.ok === 'boolean') return {ok: j.ok, wrong: String(j.wrong || ''), right: String(j.right || '')};
      if (j.ok === 'true' || j.ok === 'false') return {ok: j.ok === 'true', wrong: String(j.wrong || ''), right: String(j.right || '')};
    } catch (e) { /* try the next one */ }
  }
  return null;
}

module.exports = {messages, parse, SYSTEM};
