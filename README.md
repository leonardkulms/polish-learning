# Pisz · Popraw · Powtórz – Polish A1 trainer

A translation drill for learning Polish from German, built on the Doctrina method:

1. **Pisz** (write): translate a German sentence into Polish, using only grammar you have already met.
2. **Popraw** (correct): every mistake is corrected with a one-line rule and the exact row of the grammar table.
3. **Powtórz** (repeat): each mistake comes back in a new sentence until you write it correctly without help.

## What's inside

- **22 chapters covering A1 and the start of A2**: *być* and gender, adjectives, present-tense verb groups, the accusative, genitive, instrumental and locative, plural, modal verbs and *się*, numbers and time, past tense, *pan/pani*, dative, *jechać/jeździć* and days of the week, pronouns and *wiedzieć/umieć/znać*, future with *będę* and months, shopping (genitive and instrumental plural), double negation and frequent small words, *swój* and *u/od/przez*, verb aspect, imperative. About 260 sentences, each with a grammar table and word list.
- **A reading text at the start of every chapter**, written only with that chapter's grammar and vocabulary, with tap-a-word glosses (base form + German meaning) and three comprehension questions.
- **Free writing at the end of each chapter**: a short task (e.g. "Was hast du gestern gemacht?"), corrected by Claude; mistakes go into the error notebook with their own sentence.
- **"Achtung, Deutsch!" notes**: typical traps for German speakers per chapter, shown with the grammar table and the reading text.
- **Spaced review**: every grammar row gets a schedule (1 → 3 → 7 → 16 → 35 … days). While rows are due, every third sentence is a mixed review sentence.
- **Error notebook**: short-term repeats of each missed form.
- **Inflection tables**: a "Formen" button after a mistake shows the word's full table (SGJP/Morfeusz data).
- **Real sentences from Tatoeba**: 2,439 Polish–German pairs filtered to the course level by vocabulary and grammar.
- **Listening mode ("Hören")**: dictation – hear a known Polish sentence (browser voice, normal or slow) and type it; checked locally, no Claude calls.
- **Extras**: a "Lesetext" button on every exercise, a "Neu" hint the first time a rule appears, "Warum?" explanations, example sentences for missed words, read-aloud, a daily goal of 15 sentences.

## How it runs

The app is a single page (`index.html`) plus two data files (`lex.json`, `tat.json`). It was built as a [claude.ai](https://claude.ai) artifact and uses these artifact capabilities when they are available:

- `sample`: Claude Haiku checks free-form answers and writes review sentences.
- `db` + `user`: progress is saved per user and synced across devices.

Without them, the page still works: answers are checked against the stored solutions, and progress is kept in the browser's `localStorage`.

To run it locally, serve the folder over HTTP (the page loads its JSON with `fetch`, which doesn't work from `file://`):

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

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

## Credits and licenses of third-party data

- **Tatoeba** sentences (`tat.json`): © Tatoeba contributors, [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Each sentence keeps its Tatoeba ID and is linked in the app.
- **Inflection data** (`lex.json`): generated with [Morfeusz 2](http://morfeusz.sgjp.pl/) using the [SGJP](http://sgjp.pl/) dictionary (Institute of Computer Science, Polish Academy of Sciences), 2-clause BSD license.

The course content (sentences, grammar tables, reading texts) was written with Claude and has not yet been reviewed by a native speaker.
