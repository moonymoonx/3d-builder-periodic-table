import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '../tools/build.mjs';

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/color-hue-export.js');

test('bundler exports every name of a comma-separated export const', () => {
  const code = bundle(fixture);
  const mod = new Function(`${code}\nreturn __m0;`)();
  assert.equal(mod.HUE_VIOLET, 400);
  assert.equal(mod.HUE_RED, 680);
});
