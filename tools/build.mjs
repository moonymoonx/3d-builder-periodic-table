#!/usr/bin/env node
// Builds ./index.html — ONE self-contained offline page:
//   * three.js r170 (node_modules/three/build/three.module.min.js) inlined, wrapped in an IIFE
//   * our ES modules (src/app/main.js and everything it imports) bundled in dependency order
//   * data/elements.json embedded as ONE <script type="application/json" id="pt-data"> block
//   * CSS inlined (design tokens -> custom properties + src/styles/*.css); no fonts, images, models or network requests
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rel = p => path.relative(ROOT, p);
const MAX_BYTES = 2 * 1024 * 1024;

// ---- three.js ---------------------------------------------------------------------------
function wrapThree() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/three/package.json'), 'utf8'));
  if (pkg.version !== '0.170.0') throw new Error(`expected three@0.170.0, found ${pkg.version}`);
  const src = fs.readFileSync(path.join(ROOT, 'node_modules/three/build/three.module.min.js'), 'utf8');
  const m = src.match(/export\s*\{([^}]*)\}\s*;?\s*$/);
  if (!m) throw new Error('three.module.min.js: export list not found');
  const body = src.slice(0, m.index);
  if (/\bimport\s*[{*(]|import\.meta/.test(body)) throw new Error('three.module.min.js has imports; cannot inline as IIFE');
  const pairs = m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const p = s.split(/\s+as\s+/);
    return p.length === 2 ? `${p[1]}:${p[0]}` : `${p[0]}:${p[0]}`;
  });
  return { code: `const __THREE=(()=>{${body}\nreturn{${pairs.join(',')}};})();`, version: pkg.version };
}

// Names bound by `export const A = 1, B = 2` (and let/var). Commas inside strings, templates,
// comments, regexes, or (), [], {} belong to the initializer, not to another name.
function exportBindingNames(src, start, where) {
  const fail = (msg) => { throw new Error(`${where}: ${msg}; split it into one export per name`); };
  const n = src.length;
  const skip = (i) => {
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f') { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { i += 2; while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end < 0) fail('unterminated block comment in an export');
        i = end + 2; continue;
      }
      break;
    }
    return i;
  };
  const scanString = (i) => {
    const q = src[i++];
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === q) return i + 1;
      if (src[i] === '\n') fail('unterminated string in an export');
      i++;
    }
    fail('unterminated string in an export');
  };
  const scanRegex = (i) => {
    i++;
    let inClass = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') fail('unterminated regex in an export');
      if (inClass) { if (c === ']') inClass = false; i++; continue; }
      if (c === '[') { inClass = true; i++; continue; }
      if (c === '/') {
        i++;
        while (i < n && /[a-z]/i.test(src[i])) i++;
        return i;
      }
      i++;
    }
    fail('unterminated regex in an export');
  };
  const scanTemplate = (i) => {
    i++;
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '`') return i + 1;
      if (src[i] === '$' && src[i + 1] === '{') {
        i = scanExpr(i + 2, '}');
        if (src[i] !== '}') fail('unterminated template interpolation in an export');
        i++; continue;
      }
      i++;
    }
    fail('unterminated template in an export');
  };
  const scanIdent = (i) => { i++; while (i < n && /[\w$]/.test(src[i])) i++; return i; };
  const scanNumber = (i) => {
    if (src[i] === '0' && /[xXoObB]/.test(src[i + 1] || '')) {
      i += 2; while (i < n && /[\da-fA-F_]/.test(src[i])) i++; return i;
    }
    while (i < n && /[\d._]/.test(src[i])) i++;
    if (src[i] === 'e' || src[i] === 'E') {
      i++; if (src[i] === '+' || src[i] === '-') i++;
      while (i < n && /[\d_]/.test(src[i])) i++;
    }
    if (src[i] === 'n') i++;
    return i;
  };
  // `return /a/` is a regex; `a / b` is division. Unary words do not end an expression.
  const unaryWord = new Set(['return', 'throw', 'case', 'typeof', 'void', 'delete', 'new', 'await', 'yield', 'in', 'of', 'instanceof']);
  function scanExpr(i, stop) {
    let depth = 0, exprEnd = false;
    while (i < n) {
      i = skip(i);
      if (i >= n) return i;
      const c = src[i];
      if (depth === 0 && stop.includes(c)) return i;
      if (c === '\'' || c === '"') { i = scanString(i); exprEnd = true; continue; }
      if (c === '`') { i = scanTemplate(i); exprEnd = true; continue; }
      if (c === '/' && !exprEnd) { i = scanRegex(i); exprEnd = true; continue; }
      if (c === '(' || c === '[' || c === '{') { depth++; exprEnd = false; i++; continue; }
      if (c === ')' || c === ']' || c === '}') {
        if (depth === 0) fail(`lost track of an export near ${JSON.stringify(src.slice(i, i + 40))}`);
        depth--; exprEnd = true; i++; continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        const from = i; i = scanIdent(i);
        exprEnd = !unaryWord.has(src.slice(from, i));
        continue;
      }
      if (c >= '0' && c <= '9') { i = scanNumber(i); exprEnd = true; continue; }
      if (c === '.' && src[i + 1] >= '0' && src[i + 1] <= '9') { i = scanNumber(i); exprEnd = true; continue; }
      if ((c === '+' || c === '-') && src[i + 1] === c && exprEnd) { i += 2; continue; }
      exprEnd = false; i++;
    }
    return i;
  }
  const names = [];
  let i = start;
  while (true) {
    i = skip(i);
    if (i >= n || src[i] === ';') return names;
    if (src[i] === '{' || src[i] === '[') fail('destructuring export is not supported');
    if (!/[A-Za-z_$]/.test(src[i])) fail(`expected a binding name near ${JSON.stringify(src.slice(i, i + 40))}`);
    const from = i;
    i = scanIdent(i);
    names.push(src.slice(from, i));
    i = skip(i);
    if (src[i] === '=') i = scanExpr(i + 1, ',;');
    i = skip(i);
    if (src[i] === ',') { i++; continue; }
    return names;
  }
}

// ---- tiny ES-module bundler (for our own code only) ----------------------------------------
export function bundle(entry) {
  const mods = new Map();
  const order = [];
  const visit = (abs, stack = []) => {
    if (mods.has(abs)) {
      if (stack.includes(abs)) throw new Error('circular import: ' + [...stack, abs].map(rel).join(' -> '));
      return mods.get(abs);
    }
    const rec = { id: `__m${mods.size}`, abs };
    mods.set(abs, rec);
    let src = fs.readFileSync(abs, 'utf8');
    const header = [];
    src = src.replace(/^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?[ \t]*$/gm, (all, what, spec) => {
      what = what.trim();
      let target;
      if (spec === 'three') target = '__THREE';
      else if (spec.startsWith('.')) target = visit(path.resolve(path.dirname(abs), spec), [...stack, abs]).id;
      else throw new Error(`${rel(abs)}: unsupported import "${spec}"`);
      const ns = what.match(/^\*\s+as\s+(\w+)$/);
      if (ns) header.push(`const ${ns[1]}=${target};`);
      else if (/^\{[\s\S]*\}$/.test(what)) header.push(`const {${what.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ':')).join(',')}}=${target};`);
      else throw new Error(`${rel(abs)}: unsupported import form "${what}"`);
      return '';
    });
    if (/^\s*import\s/m.test(src)) throw new Error(`${rel(abs)}: unparsed import statement`);
    const exportsList = [];
    src = src.replace(/^export\s+(async\s+function\*?|function\*?|class|const|let|var)(?=\s)/gm, (all, kw, offset, whole) => {
      const after = offset + all.length;
      if (kw === 'const' || kw === 'let' || kw === 'var') {
        exportsList.push(...exportBindingNames(whole, after, rel(abs)));
      } else {
        const name = whole.slice(after).match(/^\s+([A-Za-z_$][\w$]*)/);
        if (!name) throw new Error(`${rel(abs)}: export ${kw} has no name`);
        exportsList.push(name[1]);
      }
      return kw;
    });
    src = src.replace(/^export\s*\{([^}]*)\};?/gm, (all, list) => {
      for (const s of list.split(',').map(x => x.trim()).filter(Boolean)) { const p = s.split(/\s+as\s+/); exportsList.push(p.length === 2 ? `${p[1]}:${p[0]}` : p[0]); }
      return '';
    });
    if (/^export\s/m.test(src)) throw new Error(`${rel(abs)}: unsupported export form`);
    rec.code = `const ${rec.id}=(()=>{\n${header.join('\n')}\n${src}\nreturn{${exportsList.join(',')}};\n})();`;
    order.push(rec);
    return rec;
  };
  visit(path.resolve(entry));
  return order.map(r => `// ${rel(r.abs)}\n${r.code}`).join('\n');
}

// Conservative minifier: drop full-line comments, JSDoc blocks, indentation and blank lines.
function squeezeJS(code) {
  const out = [];
  let inDoc = false;
  for (let line of code.split('\n')) {
    const t = line.trim();
    if (inDoc) { if (t.endsWith('*/')) inDoc = false; continue; }
    if (t.startsWith('/**') || (t.startsWith('/*') && !t.includes('*/'))) { if (!t.endsWith('*/')) inDoc = true; continue; }
    if (t.startsWith('//') || t === '') continue;
    out.push(t);
  }
  return out.join('\n');
}
const squeezeCSS = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,>])\s*/g, '$1').replace(/;}/g, '}').trim();

// ---- assemble -------------------------------------------------------------------------------
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
const three = wrapThree();
const appJS = squeezeJS(bundle(path.join(ROOT, 'src/app/main.js')));
for (const [re, why] of [[/\bfetch\s*\(/, 'fetch()'], [/XMLHttpRequest/, 'XMLHttpRequest'], [/\bimport\s*\(/, 'dynamic import'], [/new\s+WebSocket/, 'WebSocket'], [/navigator\.sendBeacon/, 'sendBeacon']]) {
  if (re.test(appJS)) throw new Error(`app code must not use ${why} (offline page, nothing fetched at runtime)`);
}
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/elements.json'), 'utf8'));
// Stamp a content id, not git HEAD or today's date: CI rebuilds the committed tree and
// requires index.html to match. A HEAD stamp would change in the commit that records the rebuild.
const stamp = crypto.createHash('sha256');
const walk = dir => {
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p);
    else { stamp.update(rel(p)); stamp.update(fs.readFileSync(p)); }
  }
};
walk(path.join(ROOT, 'src'));
stamp.update(fs.readFileSync(path.join(ROOT, 'data/elements.json')));
stamp.update(three.version);
data.build = { date: String(data.meta?.built || '').slice(0, 10), commit: stamp.digest('hex').slice(0, 7), three: three.version };
const dataJSON = JSON.stringify(data).replace(/</g, '\\u003c');
// CSS: design tokens (src/design/tokens.js -> custom properties) + stylesheet modules in a fixed order.
// base (page, type, 3D labels) -> kit (shared components) -> places (home, card, heat, atom, sample, patterns).
const tokens = await import(pathToFileURL(path.join(ROOT, 'src/design/tokens.js')).href);
const CSS_ORDER = ['base.css', 'kit.css', 'home.css', 'card.css', 'heat.css', 'atom.css', 'sample.css', 'patterns.css'];
const css = squeezeCSS([tokens.cssVars(), ...CSS_ORDER.map(f => fs.readFileSync(path.join(ROOT, 'src/styles', f), 'utf8'))].join('\n'));
const template = fs.readFileSync(path.join(ROOT, 'src/index.html'), 'utf8');
const js = `${three.code}\n${appJS}`.replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('/*__CSS__*/', () => css)
  .replace('__DATA__', () => dataJSON)
  .replace('/*__JS__*/', () => js);
if (/__DATA__|__CSS__|__JS__/.test(html)) throw new Error('template placeholder not replaced');
if (/<(link|img|iframe|source|video|audio)\b[^>]*\b(src|href)\s*=\s*["']?https?:/i.test(html.replace(dataJSON, ''))) throw new Error('external resource reference in HTML');
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
const bytes = Buffer.byteLength(html);
const kb = n => `${(n / 1024).toFixed(0)} KB`;
console.log(`index.html: ${kb(bytes)} (three ${kb(three.code.length)}, app ${kb(appJS.length)}, data ${kb(dataJSON.length)}, css ${kb(css.length)})`);
if (bytes > MAX_BYTES) { console.error(`FAIL: index.html is ${bytes} bytes > 2 MB.`); process.exit(1); }
}
