import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, 'clips');
const FPS = 30;
const BASE = process.env.PT_BASE || 'http://127.0.0.1:8765/index.html';
fs.mkdirSync(ROOT, { recursive: true });

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function openPage(hash, vp = { width: 1920, height: 1080 }) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.clock.install();
  await page.goto(`${BASE}${hash ? '#' + hash : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pt && window.__pt.E && window.__pt.E.active, null, { timeout: 45000 });
  await page.waitForFunction(() => {
    const loading = document.getElementById('loading');
    return !loading || loading.classList.contains('done') || !document.body.contains(loading);
  }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1600);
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
      quality: 90,
    });
    if (i % 30 === 0) console.log(`  ${name} ${i}/${n} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  const out = path.join(ROOT, `${name}.mp4`);
  const ff = spawnSync('ffmpeg', [
    '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium',
    '-movflags', '+faststart', out,
  ], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error(`ffmpeg failed for ${name}`);
  console.log(`wrote ${out}`);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

{
  console.log('CLIP table');
  const page = await openPage('v=table&lang=en');
  await page.addStyleTag({
    content: '.hero-loupe,.hero-hint,[class*="hint"]{display:none!important}',
  });
  await page.evaluate(() => {
    window.__pt.table.introSweep();
    window.__pt.table.setBreath?.(0);
  });
  await capture(page, 'table', 6.4, async (i) => {
    if (i === 28) {
      await page.evaluate(() => {
        window.__pt.E.rig.flyTo({ theta: 0.48, phi: 0.62 }, 2.35);
      });
    }
  });
  await page.close();
}

{
  console.log('CLIP lenses');
  const page = await openPage('v=table&lang=en');
  const gold = await page.evaluate(() => {
    const s = window.__pt.table.screenOf(79);
    return { x: s.x, y: s.y + 4 };
  });
  await capture(page, 'lenses', 9.2, async (i) => {
    if (i === 6) await page.mouse.move(gold.x, gold.y, { steps: 10 });
    if (i === 36) {
      await page.mouse.move(80, 80);
      await page.locator('.hero-lenses .ui-chip', { hasText: 'Solid, liquid, gas' }).click();
    }
    if (i >= 78 && i <= 168) {
      const t = ease((i - 78) / 90);
      const T = lerp(293.15, 1680, t);
      await page.evaluate((temp) => window.__pt.set({ T: temp }), T);
    }
    if (i === 186) await page.locator('.hero-lenses .ui-chip', { hasText: 'Heft' }).click();
  });
  await page.close();
}

{
  console.log('CLIP forge');
  const page = await openPage('v=table&el=Fe&card=1&lang=en');
  await capture(page, 'forge', 14.0, async (i) => {
    if (i === 16) await page.locator('.ui-door', { hasText: /Hold a piece/ }).click();
    if (i >= 108 && i <= 390) {
      const t = ease((i - 108) / 282);
      const T = t < 0.42
        ? lerp(293.15, 1818, t / 0.42)
        : t < 0.78
          ? lerp(1818, 3148, (t - 0.42) / 0.36)
          : lerp(3148, 3280, (t - 0.78) / 0.22);
      await page.evaluate((temp) => window.__pt.set({ T: temp }), T);
    }
  });
  await page.close();
}

{
  console.log('CLIP atom');
  const page = await openPage('v=atom&el=C&lang=en');
  await capture(page, 'atom', 9.2, async (i) => {
    if (i === 10) {
      await page.mouse.move(820, 540);
      await page.mouse.down();
    }
    if (i > 10 && i < 70) {
      const t = (i - 10) / 60;
      await page.mouse.move(820 + t * 160, 540 - t * 30);
    }
    if (i === 70) await page.mouse.up();
    if (i === 90) await page.locator('[data-mode="cloud"]').click();
    if (i === 150) await page.locator('[data-mode="light"]').click();
    if (i === 200) {
      await page.mouse.move(780, 500);
      await page.mouse.down();
    }
    if (i > 200 && i < 250) {
      const t = (i - 200) / 50;
      await page.mouse.move(780 + t * 120, 500 + t * 20);
    }
    if (i === 250) await page.mouse.up();
  });
  await page.close();
}

{
  console.log('CLIP patterns');
  const page = await openPage('v=trends&el=Fe&p=ie1&lang=en');
  await capture(page, 'patterns', 4.0, async (i) => {
    if (i === 50) await page.mouse.move(980, 620, { steps: 6 });
  });
  await page.close();
}

{
  console.log('CLIP compare');
  const page = await openPage('v=compare&el=Na&el2=Cs&lang=en');
  await capture(page, 'compare', 3.6, async (i) => {
    if (i === 8) {
      await page.mouse.move(900, 560);
      await page.mouse.down();
    }
    if (i > 8 && i < 70) {
      const t = (i - 8) / 62;
      await page.mouse.move(900 + t * 140, 560 - t * 24);
    }
    if (i === 70) await page.mouse.up();
  });
  await page.close();
}

{
  console.log('CLIP lang');
  const page = await openPage('v=table&lang=en');
  await capture(page, 'lang', 3.8, async (i) => {
    if (i === 28) await page.locator('button', { hasText: /^VI$/ }).click();
  });
  await page.close();
}

{
  console.log('CLIP phone');
  const page = await openPage('v=table&lang=en', { width: 390, height: 844 });
  const whole = page.getByRole('button', { name: /Whole table/i });
  if (await whole.count()) {
    await whole.click();
    await page.clock.runFor(900);
  }
  await page.evaluate(() => {
    const bar = document.querySelector('.hero-lenses');
    if (bar) bar.scrollLeft = 0;
  });
  await capture(page, 'phone', 4.2, async (i) => {
    if (i === 18) {
      await page.evaluate(() => {
        const bar = document.querySelector('.hero-lenses');
        if (bar) bar.scrollLeft = 0;
      });
    }
    if (i === 36) {
      await page.locator('.hero-lenses .ui-chip', { hasText: 'Heft' }).click();
      await page.evaluate(() => {
        const bar = document.querySelector('.hero-lenses');
        const chip = [...document.querySelectorAll('.hero-lenses .ui-chip')].find((el) => el.textContent.trim() === 'Heft');
        if (bar && chip) bar.scrollLeft = Math.max(0, chip.offsetLeft - 16);
      });
    }
  });
  await page.close();
}

await browser.close();
console.log('ALL CLIPS DONE');
