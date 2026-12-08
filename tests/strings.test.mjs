// English and Vietnamese UI keys stay in lockstep, and the picometre gloss has one source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STRINGS } from '../src/app/i18n.js';
import { pmGloss, pmGlossPlural } from '../src/app/content/unit-gloss.js';
import { ATOM_KEYS, ATOM_VI_KEYS } from '../src/app/content/strings-atom.js';
import { HOME_KEYS, HOME_VI_KEYS } from '../src/app/content/strings-home.js';
import { PATTERNS_KEYS, PATTERNS_VI_KEYS } from '../src/app/content/strings-patterns.js';
import { SAMPLE_KEYS, SAMPLE_VI_KEYS } from '../src/app/content/strings-sample.js';

/** Keys present in one language and absent in the other. */
function keyGap(enKeys, viKeys) {
  const en = new Set(enKeys);
  const vi = new Set(viKeys);
  return {
    missingInVi: enKeys.filter(k => !vi.has(k)),
    missingInEn: viKeys.filter(k => !en.has(k)),
  };
}

const PAIRS = [
  ['atom', ATOM_KEYS, ATOM_VI_KEYS],
  ['home', HOME_KEYS, HOME_VI_KEYS],
  ['patterns', PATTERNS_KEYS, PATTERNS_VI_KEYS],
  ['sample', SAMPLE_KEYS, SAMPLE_VI_KEYS],
];

test('a missing Vietnamese key is reported', () => {
  const gap = keyGap(['units.pm', 'atom.scale.cap'], ['units.pm']);
  assert.deepEqual(gap.missingInVi, ['atom.scale.cap']);
  assert.deepEqual(gap.missingInEn, []);
  const extra = keyGap(['units.pm'], ['units.pm', 'forge.d.cellSub']);
  assert.deepEqual(extra.missingInVi, []);
  assert.deepEqual(extra.missingInEn, ['forge.d.cellSub']);
});

test('English and Vietnamese string keys match', () => {
  for (const [name, en, vi] of PAIRS) {
    assert.ok(en.length > 0 && vi.length > 0, name);
    assert.deepEqual(keyGap(en, vi), { missingInVi: [], missingInEn: [] }, name);
  }
  // i18n.js has no *_VI_KEYS export; the live dictionaries include it.
  assert.deepEqual(keyGap(Object.keys(STRINGS.en), Object.keys(STRINGS.vi)), { missingInVi: [], missingInEn: [] }, 'merged');
});

test('the picometre gloss is written once and the sentences that use it are unchanged', () => {
  const glossFiles = ['strings-atom.js', 'strings-home.js', 'strings-patterns.js', 'strings-sample.js'];
  for (const f of glossFiles) {
    const src = fs.readFileSync(new URL(`../src/app/content/${f}`, import.meta.url), 'utf8');
    assert.equal(src.includes('trillionth'), false, `${f} still copies the English gloss`);
    assert.equal(src.includes('phần nghìn tỉ'), false, `${f} still copies the Vietnamese gloss`);
  }
  assert.equal(pmGloss.en, 'a trillionth of a metre');
  assert.equal(pmGloss.vi, 'một phần nghìn tỉ mét');
  assert.equal(pmGlossPlural.en, 'trillionths of a metre');
  assert.equal(pmGlossPlural.vi, 'phần nghìn tỉ mét');

  const en = STRINGS.en, vi = STRINGS.vi;
  assert.equal(en['atom.scale.cap'], `a picometre is ${pmGloss.en}`);
  assert.equal(en['atom.row.cloudNote'], `A picometre is ${pmGloss.en}. The outer electrons stay within this distance 90 % of the time, in this model.`);
  assert.equal(en['forge.d.cellSub'], `a picometre (pm) is ${pmGloss.en}`);
  assert.equal(en['units.pm'], `pm: a picometre, ${pmGloss.en}`);
  assert.equal(en['patterns.rCov.cap'], `covalent radius (Cordero 2008); a picometre is ${pmGloss.en}`);
  assert.equal(en['sample.d.cellSub'], `its sides, in picometres (${pmGlossPlural.en})`);
  assert.equal(en['sample.d.cellSubHex'], `its sides, in picometres (${pmGlossPlural.en}): a across, c up`);

  assert.equal(vi['atom.scale.cap'], `một picomet là ${pmGloss.vi}`);
  assert.equal(vi['atom.row.cloudNote'], `Một picomet là ${pmGloss.vi}. Các electron ngoài cùng ở trong khoảng cách này 90 % thời gian, theo mô hình này.`);
  assert.equal(vi['forge.d.cellSub'], `một picômét (pm) là ${pmGloss.vi}`);
  assert.equal(vi['units.pm'], `pm: picomet, ${pmGloss.vi}`);
  assert.equal(vi['patterns.rCov.cap'], `bán kính cộng hóa trị (Cordero 2008); một picomet là ${pmGloss.vi}`);
  assert.equal(vi['sample.d.cellSub'], `độ dài các cạnh, tính bằng picômét (${pmGlossPlural.vi})`);
  assert.equal(vi['sample.d.cellSubHex'], `độ dài các cạnh, tính bằng picômét (${pmGlossPlural.vi}): a ngang, c đứng`);
});
