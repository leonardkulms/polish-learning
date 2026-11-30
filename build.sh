#!/usr/bin/env bash
# Rebuilds lex.json, tat.json and kapitel.html from the course in index.html and a Tatoeba export.
# Usage: ./build.sh path/to/Sentence_pairs_in_Polish-German.tsv
set -euo pipefail
pip install morfeusz2 >/dev/null
mkdir -p build
node tools/dump.js > build/all.json
python3 tools/lex.py "${1:-data/Sentence_pairs_in_Polish-German.tsv}"
python3 tools/tables.py
python3 tools/tat.py
node tools/overview.js   # kapitel.html (uses lex.json for glosses)
