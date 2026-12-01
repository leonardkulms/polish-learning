// Build the static, AI-free site for GitHub Pages:  node tools/site.js [outDir=_site]
//  - index.html with window.PISZ_LOCAL=true (no Claude, progress only in localStorage)
//  - Google Fonts replaced by self-hosted woff2 files (no third-party requests)
//  - lex.json, tat.json copied alongside
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(path.join(out, 'fonts'), {recursive: true});

// Fonts: keep the latin + latin-ext @font-face blocks (Polish letters live in latin-ext).
const FONTS = [['bricolage-grotesque', [400, 600, 700, 800]], ['jetbrains-mono', [400, 500]], ['dm-sans', [400, 600, 700, 800]], ['dm-mono', [400, 500]], ['caveat', [600, 700]]];
let css = '/* Self-hosted from Fontsource (SIL Open Font License 1.1) */\n';
for (const [pkg, weights] of FONTS) {
  const dir = path.join(ROOT, 'node_modules', '@fontsource', pkg);
  if (!fs.existsSync(dir)) throw new Error(`@fontsource/${pkg} missing – run npm install`);
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(out, 'fonts', `LICENSE-${pkg}.txt`));
  for (const w of weights) {
    const blocks = fs.readFileSync(path.join(dir, `${w}.css`), 'utf8').split(/(?=\/\* )/)
      .filter(b => /-latin(-ext)?-\d+-normal \*\//.test(b));
    if (blocks.length !== 2) throw new Error(`unexpected Fontsource layout for ${pkg} ${w}`);
    for (const b of blocks) {
      const file = b.match(/url\(\.\/files\/([^)]+\.woff2)\)/)[1];
      fs.copyFileSync(path.join(dir, 'files', file), path.join(out, 'fonts', file));
      css += b.replace(/src: [^;]+;/, `src: url(./${file}) format('woff2');`);
    }
  }
}
fs.writeFileSync(path.join(out, 'fonts', 'fonts.css'), css);

const fontLinks = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link href="https:\/\/fonts\.googleapis\.com[^"]+" rel="stylesheet">/;
const ICON = `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#c81d36"/><text x="16" y="23" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#fff" text-anchor="middle">P</text></svg>')}">`;
const DESC = '<meta name="description" content="Polnisch lernen durch Übersetzen: Pisz, Popraw, Powtórz. Läuft komplett im Browser, ohne Konto und ohne Tracking.">';
for (const page of ['index.html']) {
  let html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  if (!fontLinks.test(html)) throw new Error('Google Fonts links not found in ' + page);
  html = html.replace(fontLinks, '<link rel="stylesheet" href="fonts/fonts.css">');
  html = html.replace('</head>', ICON + '\n' + DESC + '\n<script>window.PISZ_LOCAL=true</script>\n</head>');
  if (/fonts\.g(oogleapis|static)\.com/.test(html)) throw new Error('third-party font URL left in ' + page);
  fs.writeFileSync(path.join(out, page), html);
}

for (const f of ['lex.json', 'tat.json', 'about.html', 'kapitel.html']) fs.copyFileSync(path.join(ROOT, f), path.join(out, f));
fs.writeFileSync(path.join(out, '.nojekyll'), '');

const size = fs.readdirSync(out, {recursive: true}).map(f => path.join(out, f)).filter(f => fs.statSync(f).isFile()).reduce((s, f) => s + fs.statSync(f).size, 0);
console.log(`built ${path.relative(process.cwd(), out) || out}: ${(size / 1024).toFixed(0)} KB`);
