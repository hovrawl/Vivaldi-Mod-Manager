const fs = require('fs');
const path = require('path');

const root = __dirname + '/..';
const dist = path.join(root, 'dist');
const srcOut = path.join(dist, 'src');

function ensureDir(p) { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); }

ensureDir(dist);

// Copy HTML & manifest to dist root
for (const file of ['manifest.json', 'popup.html', 'options.html']) {
  const from = path.join(root, file);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, path.join(dist, file));
    console.log('Copied', file);
  }
}

// Move compiled JS from dist/src to dist root with expected names
const mapping = [
  { from: 'background.js', to: 'background.js' },
  { from: 'popup.js', to: 'popup.js' },
  { from: 'options.js', to: 'options.js' }
];

for (const m of mapping) {
  const f = path.join(srcOut, m.from);
  if (fs.existsSync(f)) {
    fs.copyFileSync(f, path.join(dist, m.to));
    console.log('Prepared', m.to);
  }
}
