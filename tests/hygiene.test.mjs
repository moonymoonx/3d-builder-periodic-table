// Guardrails: review artifacts, unreachable sources, unused exports, and deleted scratch-doc
// citations must not return. npm test picks this file up with the rest of tests/*.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_ROOT_MD = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md']);
const SCRATCH = /PARALLEL\.md|DECISIONS\.md|FACTCHECK\.md|SPEC\.md|SPEC-alt\.md|PLAN\.md|PLAN-CRITIQUE\.md|REDESIGN-PLAN\.md|PROPOSALS-|NOTES-|WIRING-|reviews\//;

const walk = (dir, acc = []) => {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
};
const rel = p => path.relative(ROOT, p);
const read = p => fs.readFileSync(p, 'utf8');

test('no screenshots/, reviews/, or ref/, and no extra root markdown', () => {
  for (const dir of ['screenshots', 'reviews', 'ref']) {
    assert.equal(fs.existsSync(path.join(ROOT, dir)), false, `${dir}/ must not exist`);
  }
  const extra = fs.readdirSync(ROOT).filter(n => n.endsWith('.md') && !ALLOWED_ROOT_MD.has(n));
  assert.deepEqual(extra, [], `disallowed root markdown: ${extra.join(', ')}`);
});

test('every src JS file is reachable and every stylesheet is in CSS_ORDER', () => {
  const srcJs = walk(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'));
  const seen = new Set();
  const visit = abs => {
    if (seen.has(abs) || !fs.existsSync(abs)) return;
    seen.add(abs);
    const src = read(abs);
    for (const m of src.matchAll(/(?:import|export)\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g)) {
      if (m[1].startsWith('.')) visit(path.resolve(path.dirname(abs), m[1]));
    }
    for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      if (m[1].startsWith('.')) visit(path.resolve(path.dirname(abs), m[1]));
    }
  };
  visit(path.join(ROOT, 'src/app/main.js'));
  visit(path.join(ROOT, 'src/design/tokens.js'));
  const unreachable = srcJs.filter(f => !seen.has(f)).map(rel);
  assert.deepEqual(unreachable, [], `unreachable src JS: ${unreachable.join(', ')}`);

  const build = read(path.join(ROOT, 'tools/build.mjs'));
  const order = build.match(/const CSS_ORDER = \[([^\]]+)\]/);
  assert.ok(order, 'tools/build.mjs must declare CSS_ORDER');
  const listed = [...order[1].matchAll(/'([^']+\.css)'/g)].map(m => m[1]).sort();
  const onDisk = fs.readdirSync(path.join(ROOT, 'src/styles')).filter(n => n.endsWith('.css')).sort();
  assert.deepEqual(listed, onDisk, 'every src/styles/*.css file must be listed in CSS_ORDER');
});

function exportNames(src) {
  const names = [];
  const re = /^export\s+(?:async\s+)?(function\*?|class|const|let|var)\b/gm;
  let m;
  while ((m = re.exec(src))) {
    const kw = m[1];
    let i = m.index + m[0].length;
    const skip = () => { while (i < src.length && /\s/.test(src[i])) i++; };
    skip();
    if (kw.startsWith('function') || kw === 'class') {
      const n = src.slice(i).match(/^([A-Za-z_$][\w$]*)/);
      if (n) names.push(n[1]);
      continue;
    }
    let depth = 0, expectName = true;
    while (i < src.length) {
      const c = src[i];
      if (c === '"' || c === "'" || c === '`') {
        const q = c; i++;
        while (i < src.length) { if (src[i] === '\\') { i += 2; continue; } if (src[i] === q) { i++; break; } i++; }
        expectName = false; continue;
      }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
      if ('([{'.includes(c)) { depth++; i++; expectName = false; continue; }
      if (')]}'.includes(c)) { depth--; i++; continue; }
      if (depth === 0 && c === ';') break;
      if (depth === 0 && c === ',') { expectName = true; i++; continue; }
      if (depth === 0 && expectName) {
        skip();
        const n = src.slice(i).match(/^([A-Za-z_$][\w$]*)/);
        if (n) { names.push(n[1]); i += n[1].length; expectName = false; continue; }
      }
      i++;
    }
  }
  for (const block of src.matchAll(/^export\s*\{([^}]+)\}/gm)) {
    for (const s of block[1].split(',').map(x => x.trim()).filter(Boolean)) {
      const p = s.split(/\s+as\s+/);
      names.push((p[1] || p[0]).trim());
    }
  }
  return [...new Set(names)];
}

function moduleLoads(src, fromFile, targetAbs) {
  const named = new Set();
  const namespaces = [];
  const resolve = spec => spec.startsWith('.') ? path.resolve(path.dirname(fromFile), spec) : null;
  for (const m of src.matchAll(/(?:import|export)\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g)) {
    if (resolve(m[2]) !== targetAbs) continue;
    const what = m[1].trim();
    const namedPart = what.match(/\{([\s\S]*)\}/);
    if (namedPart) {
      for (const s of namedPart[1].split(',').map(x => x.trim()).filter(Boolean)) {
        named.add(s.split(/\s+as\s+/)[0].trim());
      }
    }
    const ns = what.match(/\*\s+as\s+(\w+)/);
    if (ns) namespaces.push(ns[1]);
  }
  for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    if (resolve(m[1]) === targetAbs) namespaces.push('__dyn');
  }
  // tools/build.mjs loads tokens.js through pathToFileURL, then calls tokens.cssVars()
  if (path.basename(fromFile) === 'build.mjs' && /tokens\.js/.test(src) && targetAbs.endsWith(`${path.sep}tokens.js`)) {
    namespaces.push('tokens');
  }
  return { named, namespaces };
}

function nsUses(src, ns, name) {
  if (ns === '__dyn') return new RegExp(`\\.${name}\\b`).test(src);
  return new RegExp(`\\b${ns}\\s*\\.\\s*${name}\\b`).test(src) || new RegExp(`\\b${ns}\\s*\\[\\s*['"]${name}['"]\\s*\\]`).test(src);
}

test('every export in src/ is imported by another src, tools, or tests file', () => {
  const srcJs = walk(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'));
  const consumers = [
    ...srcJs,
    ...walk(path.join(ROOT, 'tools')).filter(f => /\.(js|mjs)$/.test(f)),
    ...walk(path.join(ROOT, 'tests')).filter(f => /\.(js|mjs)$/.test(f)),
  ];
  const unused = [];
  for (const file of srcJs) {
    for (const name of exportNames(read(file))) {
      let used = false;
      for (const cons of consumers) {
        if (path.resolve(cons) === path.resolve(file)) continue;
        const csrc = read(cons);
        const { named, namespaces } = moduleLoads(csrc, cons, path.resolve(file));
        if (named.has(name) || namespaces.some(ns => nsUses(csrc, ns, name))) { used = true; break; }
      }
      if (!used) unused.push(`${rel(file)} :: ${name}`);
    }
  }
  assert.deepEqual(unused, [], `unused src exports:\n${unused.join('\n')}`);
});

test('src, tools, and tests do not cite deleted scratch docs', () => {
  const hits = [];
  for (const dir of ['src', 'tools', 'tests']) {
    for (const file of walk(path.join(ROOT, dir))) {
      if (!/\.(js|mjs|css)$/.test(file)) continue;
      if (rel(file) === 'tests/hygiene.test.mjs') continue;
      const text = read(file);
      if (SCRATCH.test(text)) hits.push(rel(file));
    }
  }
  assert.deepEqual(hits, [], `scratch-doc references: ${hits.join(', ')}`);
});
