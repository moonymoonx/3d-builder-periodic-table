import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, 'clips');
const FPS = 30;
const BASE = process.env.PT_BASE || 'http://127.0.0.1:8765/index.html?q=med';
fs.mkdirSync(ROOT, { recursive: true });

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

function lerp(a, b, t) { return a + (b - a) * t; }
function ease(t) { return t * t * (3 - 2 * t); }

async function openPage(hash) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.clock.install();
  await page.goto(`${BASE}#${hash}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pt && window.__pt.E && window.__pt.E.active, null, { timeout: 60000 });
  await page.waitForFunction(() => {
    const loading = document.getElementById('loading');
    return !loading || loading.classList.contains('done') || !document.body.contains(loading);
  }, null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => window.__pt.E.tier === 'med' || window.__pt.E.tier === 'high', null, { timeout: 15000 });
  await page.waitForTimeout(2600);
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 40);
  return page;
}

async function capture(page, name, seconds, onFrame) {
  const dir = path.join(ROOT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(seconds * FPS);
  const dt = 1000 / FPS;
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    if (onFrame) await onFrame(i, n, page);
    await page.clock.runFor(dt);
    await page.screenshot({
      path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`),
      type: 'jpeg',
      quality: 92,
      timeout: 120000,
    });
    if (i % 30 === 0) console.log(`  ${name} ${i}/${n} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  const out = path.join(ROOT, `${name}.mp4`);
  const ff = spawnSync('ffmpeg', [
    '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '15', '-preset', 'medium',
    '-movflags', '+faststart', out,
  ], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error(`ffmpeg failed for ${name}`);
  console.log(`wrote ${out}`);
}

async function drag(page, i, start, end, x0, y0, x1, y1) {
  if (i === start) {
    await page.mouse.move(x0, y0);
    await page.mouse.down();
  }
  if (i > start && i < end) {
    const t = (i - start) / (end - start);
    await page.mouse.move(lerp(x0, x1, t), lerp(y0, y1, t));
  }
  if (i === end) await page.mouse.up();
}

{
  console.log('CLIP table');
  const page = await openPage('v=table&lang=en');
  await page.addStyleTag({ content: '.hero-loupe,.hero-hint{display:none!important}' });
  await page.evaluate(() => {
    window.__pt.table.introSweep();
    window.__pt.table.setBreath?.(0);
  });
  await capture(page, 'table', 9.4, async (i) => {
    if (i === 24) {
      await page.evaluate(() => window.__pt.E.rig.flyTo({ theta: 0.38, phi: 0.72 }, 2.4));
    }
    if (i === 126) {
      const p = await page.evaluate(() => {
        const s = window.__pt.table.screenOf(26);
        return { x: s.x, y: s.y + 2 };
      });
      await page.mouse.click(p.x, p.y);
    }
    if (i === 198) {
      await page.getByText('Look inside the atom', { exact: false }).first().click();
    }
  });
  await page.close();
}

{
  console.log('CLIP iron');
  const page = await openPage('v=atom&el=Fe&lang=en');
  await capture(page, 'iron', 8.0, async (i) => {
    await drag(page, i, 10, 48, 820, 520, 940, 490);
    if (i === 54) await page.locator('[data-mode="cloud"]').click();
    await drag(page, i, 78, 220, 780, 530, 1080, 490);
  });
  await page.close();
}

{
  console.log('CLIP uranium');
  const page = await openPage('v=atom&el=U&orb=5f_z3&lang=en');
  await capture(page, 'uranium', 7.6, async (i) => {
    await drag(page, i, 8, 210, 760, 530, 1140, 470);
  });
  await page.close();
}

{
  console.log('CLIP neon');
  const page = await openPage('v=atom&el=Ne&lang=en');
  await capture(page, 'neon', 7.2, async (i) => {
    if (i === 10) await page.locator('[data-mode="light"]').click();
    await drag(page, i, 48, 190, 840, 500, 980, 470);
  });
  await page.close();
}

{
  console.log('CLIP mercury');
  const page = await openPage('v=hold&el=Hg&lang=en');
  await capture(page, 'mercury', 5.2, async (i) => {
    await drag(page, i, 10, 130, 860, 520, 1080, 470);
  });
  await page.close();
}

{
  console.log('CLIP phosphorus');
  const page = await openPage('v=hold&el=P&lang=en');
  await capture(page, 'phosphorus', 5.2, async (i) => {
    await drag(page, i, 10, 130, 900, 500, 700, 460);
  });
  await page.close();
}

{
  console.log('CLIP forge');
  const page = await openPage('v=heat&el=Fe&lang=en');
  await page.evaluate(() => window.__pt.set({ T: 419.15 }));
  await page.clock.runFor(400);
  await capture(page, 'forge', 10.0, async (i) => {
    if (i < 36) {
      await page.evaluate(() => window.__pt.set({ T: 419.15 }));
      return;
    }
    const t = ease(Math.min(1, (i - 36) / 230));
    const T = t < 0.55
      ? lerp(419.15, 1761.15, t / 0.55)
      : lerp(1761.15, 1873.15, (t - 0.55) / 0.45);
    await page.evaluate((temp) => window.__pt.set({ T: temp }), T);
  });
  await page.close();
}

{
  console.log('CLIP gold');
  const page = await openPage('v=compare&el=Au&el2=Hg&lang=en');
  await capture(page, 'gold', 5.0, async (i) => {
    await drag(page, i, 12, 120, 820, 560, 980, 520);
  });
  await page.close();
}

{
  console.log('CLIP carbon');
  const page = await openPage('v=compare&el=C&el2=C&lang=en');
  await capture(page, 'carbon', 5.0, async (i) => {
    await drag(page, i, 12, 120, 700, 520, 860, 480);
  });
  await page.close();
}

{
  console.log('CLIP heft');
  const page = await openPage('v=table&lens=density&lang=en');
  await capture(page, 'heft', 4.6, async (i) => {
    if (i === 8) await page.evaluate(() => window.__pt.E.rig.flyTo({ theta: 0.28, phi: 0.78 }, 2.4));
  });
  await page.close();
}

{
  console.log('CLIP sweep');
  const page = await openPage('v=table&lens=heat&T=293.15&lang=en');
  await capture(page, 'sweep', 5.4, async (i) => {
    const t = ease(Math.min(1, i / 140));
    const T = lerp(73.15, 1273.15, t);
    await page.evaluate((temp) => window.__pt.set({ T: temp }), T);
  });
  await page.close();
}

{
  console.log('CLIP lang');
  const page = await openPage('v=table&lang=en');
  await capture(page, 'lang', 4.0, async (i) => {
    if (i === 18) await page.locator('button', { hasText: /^VI$/ }).click();
  });
  await page.close();
}

await browser.close();
console.log('ALL CLIPS DONE');
