# Pisz · Popraw · Powtórz – Polish A1 trainer

**Live:** https://polnisch.byleo.xyz (static, AI-free version)

A translation drill for learning Polish from German:

1. **Pisz** (write): translate a German sentence into Polish, using only grammar you have already met.
2. **Popraw** (correct): every mistake is corrected with a one-line rule and the exact row of the grammar table.
3. **Powtórz** (repeat): each mistake comes back in a new sentence until you write it correctly without help.

## What's inside

- **22 chapters covering A1 and the start of A2**: *być* and gender, adjectives, present-tense verb groups, the accusative, genitive, instrumental and locative, plural, modal verbs and *się*, numbers and time, past tense, *pan/pani*, dative, *jechać/jeździć* and days of the week, pronouns and *wiedzieć/umieć/znać*, future with *będę* and months, shopping (genitive and instrumental plural), double negation and frequent small words, *swój* and *u/od/przez*, verb aspect, imperative. About 260 sentences, each with a grammar table and word list.
- **A reading text at the start of every chapter**, written only with that chapter's grammar and vocabulary, with tap-a-word glosses (base form + German meaning) and three comprehension questions.
- **Free writing at the end of each chapter** (Claude version): a short task (e.g. "Was hast du gestern gemacht?"), corrected by Claude; mistakes go into the error notebook with their own sentence.
- **"Achtung, Deutsch!" notes**: typical traps for German speakers per chapter, shown with the grammar table and the reading text.
- **Spaced review**: every grammar row gets a schedule (1 → 3 → 7 → 16 → 35 … days). While rows are due, every third sentence is a mixed review sentence.
- **Error notebook**: short-term repeats of each missed form.
- **Inflection tables**: a "Formen" button after a mistake shows the word's full table (SGJP/Morfeusz data).
- **Real sentences from Tatoeba**: 2,439 Polish–German pairs filtered to the course level by vocabulary and grammar.
- **Vocabulary trainer ("Wörter")**: the German word, you type the Polish base form. One chapter or all finished chapters mixed, ten words per round, five boxes (again after 1, 3, 7, 16, 35 days). A form of the right word ("zła" for "zły") counts as "Fast" and comes again in the same round; missing Polish letters count as a mistake.
- **Extras**: a "Lesetext" button on every exercise, a "Neu" hint the first time a rule appears, "Warum?" explanations, example sentences for missed words, read-aloud, a daily goal of 15 sentences.

## Story chapters

All 22 chapters are one continuing story, *Leo und Caro besuchen Kasia in Krakau*. Leo tells it in the first person;
about a third of the lines are dialogue, the rest narration. A story chapter (`story: {t, i, f}` in `C`) has its exercise
sentences in episode order, each with an optional speaker (`[de, pl, alts, focus, speaker]`):

- You translate the episode sentence by sentence; the Polish lines so far are shown above the current sentence.
- After 4 story sentences comes a short practice round (2 items, 3 if mistakes are due). Due mistakes take slots 1
  and 3; slot 2 rotates Verb-Training, mixed review and Tatoeba. With 6+ open mistakes, mistakes take every slot;
  with 12+ the story runs get shorter (2 sentences, then up to 3 mistakes) – the story never waits until the notebook is empty.
- Practice items prefer real Tatoeba sentences, then finished story lines, and only then generated ones.
- Place names that look different in Polish (Krakau = Kraków, Warschau, Danzig, Polen) are given with the task the
  first two times.
- At the end you read the whole episode (with speakers, audio and questions); its text stays hidden before that
  (no "Lesetext" button, not in the vocabulary panel or example sentences).
- Generated sentences get the cast and what has happened so far (`STORY_CAST`, `storyLine()`, `story.f`), so they stay
  in the same world without inventing plot.
- Migration (`sv` < 4): ticks from earlier versions no longer count, since the sentences are new. All episodes show as
  "neue Episode"; the current chapter, notebook, review schedule and statistics are kept.

`test/story.test.js` checks grammar coverage, that every word is known by its chapter, the rhythm, the end-of-episode
reading, spoiler guards, the migration and the prompt.

## Design

One screen for each thing, a tab bar at the bottom (**Geschichte · Wörter · Heft**), the chapter list behind the chapter name in the header and settings behind the menu button. The header shows the episode as one segment per sentence and today's count.

- **Heft** combines the error notebook and the review schedule. Open forms are grouped by grammar row (most first, with the rule); "Diese Regel jetzt üben" puts up to 8 sentences of that row first. "Nur Fehler üben" practises only notebook items – no story – until the notebook is empty or you go back to the story.
- **Cases**: corrections (and the "Richtig angewendet" list) name the word that decides the case – `w (wo?) → Lokativ`, `z (= mit) → Instrumental`, `nie ma → Genitiv`, `być + Nomen → Instrumental` … (`triggerFor`, from the form tables). The grammar table has a **Fälle** tab: trigger → case, singular endings, the classic mix-ups, the Lokativ rules. **Welcher Fall?** drills a trigger plus a base form (`w … (park)` → `parku`) from the learned words, 10 per round, more of the triggers you get wrong.
- **Kapitel**: every chapter with its status, "Was drankommt" (grammar rows, words with German glosses, "Achtung, Deutsch" notes), "Wörter üben" and, once read, "Episode lesen".
- **Einstellungen**: statistics, design, light/dark, sound, the grammar table, the intro, the privacy notes and backup (static site).
- A short intro ("So lernst du hier") the first time.

Two designs share the same markup; only CSS differs:

- **Cisza** (default): quiet grid paper, one sentence per screen in very large type (Bricolage Grotesque, JetBrains Mono), only ink and red.
- **Podróż**: a travel diary – the trip Berlin → Kraków → Gdańsk → Berlin drawn in pencil above the exercise with a postmark for the last finished episode, the exercise as a train ticket, the words as postcards (DM Sans, DM Mono, Caveat).

Switch in the settings or with `?design=c` / `?design=b`; the choice is stored in the browser (`pisz-design`). `about.html` and `kapitel.html` only forward to the app now.

## Two versions

The same `index.html` runs in two ways:

| | Claude artifact | Static site (GitHub Pages) |
|---|---|---|
| Checking | Claude Haiku 5.5 (effort low); exact matches checked locally | Locally against the model solution and the inflection tables |
| New sentences | Generated by Claude for repeats, reviews and Verb-Training | Taken from the course and Tatoeba sentences containing the target form |
| Free writing, "Warum?" | Yes | No (need a model) |
| Progress | Per-user artifact database, synced across devices | Only in the browser's `localStorage`; backup/restore as a JSON file |
| Third-party requests | Google Fonts | None – fonts are self-hosted |

The static build is made by `tools/site.js`, which sets `window.PISZ_LOCAL=true`, swaps Google Fonts for self-hosted
Fontsource files and writes everything to `_site/`. In local mode the page never touches `window.claude`, shows a
"Deine Daten bleiben auf diesem Gerät" section explaining what is stored where, and offers export, import and
"delete everything".

Local checking accepts any stored alternative, other word order and dropped subject pronouns. For other answers it
aligns the words with the solution and explains each difference: missing Polish letters, the right word in the wrong
form (with the case or person read from the inflection table, e.g. *"hier: Akkusativ Singular"*), a different word
(with its meaning), or missing and extra words. A correct answer it doesn't know can be accepted with "War richtig".

### Static site

```sh
npm install
node tools/site.js          # → _site/
cd _site && python3 -m http.server 8000
```

`.github/workflows/pages.yml` runs the fast tests, builds `_site/` and deploys it on every push to `main`.
One-time setup: repository **Settings → Pages → Source: GitHub Actions**.

The site is served at `polnisch.byleo.xyz`: a CNAME record `polnisch → leonardkulms.github.io` at Cloudflare, set to
**DNS only** (with the Cloudflare proxy on, GitHub cannot issue the certificate and Cloudflare would see every visitor's IP,
which the privacy section rules out). `byleo.xyz` is verified in the GitHub account settings.

### Claude artifact

Built as a [claude.ai](https://claude.ai) artifact, it uses these capabilities:

- `sample`: Claude Haiku checks free-form answers and writes review sentences.
- `db` + `user`: progress is saved per user and synced across devices.

Without them (e.g. `index.html` served as is), it behaves like the static site but keeps the Google Fonts link.

## Rebuilding the data files

`lex.json` (inflection dictionary) and `tat.json` (Tatoeba sentences) are generated from the course in `index.html` and a Tatoeba export:

1. On [tatoeba.org](https://tatoeba.org/de/downloads), download **Custom exports → Sentence pairs**, Polish → German.
2. Run:

```sh
./build.sh path/to/Sentence_pairs_in_Polish-German.tsv
```

This needs Node.js, Python 3 and `morfeusz2` (installed by the script). Rerun it after changing the course sentences so the dictionary and the level filter stay in sync.

| File | Purpose |
|---|---|
| `tools/dump.js` | Extracts the course chapters from `index.html` |
| `tools/lex.py` | Maps course words to base forms and filters Tatoeba by level |
| `tools/tables.py` | Generates inflection tables → `lex.json` |
| `tools/tat.py` | Writes the filtered Tatoeba sentences → `tat.json` |
| `tools/reading_data.py` | German glosses and comprehension questions (embedded in `index.html`) |
| `tools/writing_data.py` | Free-writing tasks and contrast notes (embedded in `index.html`) |

## Tests

```bash
npm install
npm test            # everything, ~100 s
npm run test:fast   # without the long simulations, ~15 s
npm run test:sim    # only the simulations
```

The tests load `index.html` in [jsdom](https://github.com/jsdom/jsdom) with a mocked Claude (`window.claude.use('sample')`),
mocked speech synthesis and a seeded `Math.random`, so runs are deterministic and need no network or API key.

| File | What it checks |
|---|---|
| `test/harness.js` | Shared setup: `boot({state, sample})`, preset progress, mock replies, `solutionFor(de)` |
| `test/data.test.js` | Course content and data files: focus forms occur in their sentence, no row from a later chapter, every chapter has reading/questions/writing task/notes, every reading word has a gloss, `lex.json` and `tat.json` are consistent |
| `test/shell.test.js` | Views and tab bar, notebook groups and rule focus, case triggers in feedback, Fälle tab and "Welcher Fall?" drill, chapter list (glosses for every word), notebook view, design and theme switch, intro, vocabulary trainer (right / form / letters / wrong, boxes, all finished chapters) |
| `test/ui.test.js` | Daily counter, translation toggle, word glosses, comprehension questions, chapter 21 |
| `test/learning.test.js` | Grading → notebook → spaced repetition, the "War richtig" appeal, notebook entries clearing, bogus corrections filtered, daily rhythm and person balance, prefetch (no waiting on "Weiter"), free writing |
| `test/local.test.js` | Static build: never calls Claude, privacy section, local feedback texts, Verb-Training from real sentences, backup/restore/delete, site build has no third-party URLs |
| `test/ai.test.js` | AI-check evaluation: cases are course sentences the local checker rejects, response parsing, scoring with fake models (no network) |
| `test/story.test.js` | Story chapters: every grammar row in focus, every word known by its chapter, story rhythm, end-of-episode reading, no spoilers, migration, story cast in prompts |
| `test/sim.test.js` | 500 answers against an unreliable mock (garbage replies, bogus forms and rows) at 25% and 50% wrong verdicts, plus 500 answers in the local build: no errors, never stuck, notebook bounded, repeats under 60% of items, course keeps moving |

The mock recognises prompts by key phrases (`kind()` in `harness.js`); if you reword a prompt in `index.html`, update it there.
GitHub Actions runs `npm test` on every push.

## Evaluating free AI models (planned AI check for the static site)

The static site might ask a free model when the local checker rejects an answer: only "is this also correct, and if not,
which word?" – explanations keep coming from the local tables. `tools/ai-check.js` holds that prompt and the response
parser; `tools/ai-cases.json` has 35 answers the local checker rejects (16 correct alternatives, 19 real mistakes).

```sh
node tools/eval-ai.js --list                                   # current free models on OpenRouter
OPENROUTER_API_KEY=sk-or-… node tools/eval-ai.js --models <id1>,<id2> --n 24
```

It prints a table (accuracy, mistakes let through, correct answers rejected, correction found, median latency) and writes
`eval-ai-report.json`. Free OpenRouter accounts have 50 requests a day for `:free` models; each case costs one request per model.

## Credits and licenses of third-party data

- **Tatoeba** sentences (`tat.json`): © Tatoeba contributors, [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Each sentence keeps its Tatoeba ID and is linked in the app.
- **Inflection data** (`lex.json`): generated with [Morfeusz 2](http://morfeusz.sgjp.pl/) using the [SGJP](http://sgjp.pl/) dictionary (Institute of Computer Science, Polish Academy of Sciences), 2-clause BSD license.
- **Fonts** in the static site: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), [DM Sans](https://github.com/googlefonts/dm-fonts), [DM Mono](https://github.com/googlefonts/dm-mono) and [Caveat](https://github.com/googlefonts/caveat) via [Fontsource](https://fontsource.org), SIL Open Font License 1.1 (license files are copied into `_site/fonts/`).

The course content (sentences, grammar tables, reading texts) was written with Claude and has not yet been reviewed by a native speaker.
