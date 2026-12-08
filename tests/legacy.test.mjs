// The legacy sample view (dark stage, view 'sample') was retired. Old #v=sample links still
// parse so boot can redirect them. These checks fail if that view, its palette, or its
// stylesheet is wired back in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VIEWS, readHash, initHash } from '../src/app/state.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const GONE = [
  'src/app/palette.js',
  'src/app/ui/tablePanel.js',
  'src/app/ui/samplePanel.js',
  'src/styles/legacy.css',
];

function sources() {
  const out = [];
  const walk = dir => {
    for (const name of fs.readdirSync(dir)) {
      if (name === 'node_modules') continue;
      const p = path.join(dir, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (/\.(js|mjs|css)$/.test(name)) out.push(fs.readFileSync(p, 'utf8'));
    }
  };
  walk(path.join(ROOT, 'src'));
  walk(path.join(ROOT, 'tools'));
  return out.join('\n');
}

test('VIEWS does not list the retired sample view', () => {
  assert.equal(VIEWS.includes('sample'), false);
});

test('old v=sample hashes still parse so boot can redirect them', () => {
  const prev = globalThis.location;
  initHash(() => 'Fe', s => (s === 'Fe' ? 26 : s === 'C' ? 6 : 0));
  try {
    globalThis.location = { hash: '#v=sample&el=Fe&T=1300&alt=p1' };
    const out = readHash();
    assert.equal(out.view, 'sample');
    assert.equal(out.Z, 26);
    assert.equal(out.T, 1300);
    assert.equal(out.allotrope, 'p1');
    globalThis.location = { hash: '#v=quiz' };
    assert.equal(readHash().view, undefined);
  } finally {
    globalThis.location = prev;
  }
});

test('legacy sample files are gone, not imported, and body.legacy is never applied', () => {
  for (const rel of GONE) assert.equal(fs.existsSync(path.join(ROOT, rel)), false, rel);
  const blob = sources();
  assert.doesNotMatch(blob, /palette\.js|samplePanel\.js|tablePanel\.js|legacy\.css/);
  assert.doesNotMatch(blob, /classList\.(toggle|add|remove)\(\s*['"]legacy['"]/);
  assert.doesNotMatch(blob, /body\.legacy/);
  assert.match(read('src/app/main.js'), /state\.view === 'sample'/);
});

test('the crystal view takes its colours from tokens only', () => {
  const sample = read('src/app/views/sample.js');
  assert.doesNotMatch(sample, /CATEGORY_COLORS|STATE_COLORS|PHASE_POS|PHASE_NEG|palette/);
  assert.match(sample, /from '\.\.\/\.\.\/design\/tokens\.js'/);
  assert.doesNotMatch(sample, /['"]legacy['"]/);
});
