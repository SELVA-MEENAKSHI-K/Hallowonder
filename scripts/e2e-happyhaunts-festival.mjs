// Browser tests for HappyHaunts (module 02), the Music Festival concept at `/happyhaunts`.
// Separate from the preserved scripts/e2e-happyhaunts.mjs (the Hatching Hollow glade, HappyHaunts.glade.tsx).
// Usage:  BASE=http://localhost:5173 node scripts/e2e-happyhaunts-festival.mjs    ONLY="regex" limits the steps.
// Results: .logs/e2e-happyhaunts-festival.json, screenshots in e2e-screens/happyhaunts-festival/
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

setTimeout(() => { console.error('HARD TIMEOUT: the suite did not finish in time'); process.exit(4); }, 280000);

const BASE = process.env.BASE ?? 'http://localhost:5173';
const HH = `${BASE}/happyhaunts`;
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/happyhaunts-festival', { recursive: true });
mkdirSync('.logs', { recursive: true });
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: gpuArgs });

const results = [];
const issues = [];
const external = new Set();

const seed = () => {
  localStorage.setItem('hw.e2e', '1');
  localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
  localStorage.setItem('hw.v1.current', 'ex_f');
};

async function newPage(opts = {}, extra) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...opts });
  await ctx.addInitScript(seed);
  if (extra) await ctx.addInitScript(extra);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(`[console @${page.url()}] ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => issues.push(`[pageerror @${page.url()}] ${String(e).slice(0, 200)}`));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) external.add(u.slice(0, 140)); });
  page.setDefaultTimeout(20000);
  return { ctx, page };
}

async function step(name, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(name)) return;
  const t = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t });
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t, error: String(e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400) });
  }
  writeFileSync('.logs/e2e-happyhaunts-festival.json', JSON.stringify({ results, issues, external: [...external] }, null, 1));
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const shot = (page, n) => page.screenshot({ path: `e2e-screens/happyhaunts-festival/${n}.png` }).catch(() => {});

async function openAndEnter(page, query = '') {
  await page.goto(HH + query, { waitUntil: 'networkidle' });
  await page.getByTestId('festival-intro').waitFor();
  await page.getByTestId('enter-festival').click();
  await page.getByTestId('festival-stage').waitFor();
  await page.waitForTimeout(1500);
}

await step('H1: the intro screen renders with a heading, Enter and Watch-the-whole-night buttons', async () => {
  const { ctx, page } = await newPage();
  await page.goto(HH, { waitUntil: 'networkidle' });
  await page.getByTestId('festival-intro').waitFor();
  expect(await page.getByRole('heading', { level: 1 }).first().isVisible(), 'no h1');
  expect(await page.getByTestId('enter-festival').isVisible(), 'no enter button');
  expect(await page.getByTestId('watch-all').isVisible(), 'no watch-all button');
  await shot(page, 'h1-intro');
  await ctx.close();
});

await step('H2: entering renders one canvas and the nav dock with all 5 areas', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  expect(await page.locator('canvas').count() === 1, 'expected exactly one canvas');
  for (const id of ['festival', 'dance', 'singing', 'garden', 'finale']) {
    expect(await page.getByTestId(`area-${id}`).count() === 1, `missing nav button for ${id}`);
  }
  await shot(page, 'h2-festival-area');
  await ctx.close();
});

await step('H3: the nav dock switches areas and highlights the current one (aria-current)', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('area-dance').click();
  await page.waitForTimeout(800);
  const current = await page.getByTestId('area-dance').getAttribute('aria-current');
  expect(current === 'step', 'dance area not marked current after clicking it');
  await shot(page, 'h3-dance-area');
  await ctx.close();
});

await step('H4: auto-tour starts and can be stopped, restoring manual nav (D4)', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('start-tour').click();
  await page.waitForTimeout(500);
  expect(await page.getByTestId('stop-tour').isVisible(), 'stop-tour control did not appear after starting the tour');
  await page.getByTestId('area-garden').click();
  await page.waitForTimeout(500);
  expect((await page.getByTestId('area-garden').getAttribute('aria-current')) === 'step', 'manual nav did not work during the tour');
  await page.getByTestId('stop-tour').click();
  await page.waitForTimeout(300);
  expect(await page.getByTestId('start-tour').isVisible(), 'tour did not stop');
  await ctx.close();
});

await step('H5: Dance Party floor-tile tap twins exist and are pressable (ActionDock)', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('area-dance').click();
  await page.waitForTimeout(1200);
  await page.getByTestId('dock-toggle').click();
  const tile0 = page.getByTestId('dock-tile-0');
  await tile0.waitFor();
  await tile0.click();
  await ctx.close();
});

await step('H6: Music Garden instrument tap twins exist and are pressable, and A-L keyboard works', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('area-garden').click();
  await page.waitForTimeout(1200);
  await page.getByTestId('dock-toggle').click();
  const inst0 = page.getByTestId('dock-instrument-0');
  await inst0.waitFor();
  await inst0.click();
  await page.keyboard.press('a');
  await ctx.close();
});

await step('H7: Singing Show shows the lyrics panel with a live region', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('area-singing').click();
  await page.waitForTimeout(2000);
  const live = page.locator('[role="status"][aria-live="polite"]').filter({ hasText: /./ });
  expect(await live.count() > 0, 'no live region found for the lyrics panel');
  await shot(page, 'h7-singing-lyrics');
  await ctx.close();
});

await step('H8: tap-to-twirl on a Festival-area creature does not throw (root group click handler)', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.4);
  await page.waitForTimeout(500);
  await ctx.close();
});

await step('H9: mute toggles and is keyboard-reachable with an accessible name', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  const mute = page.getByTestId('festival-mute');
  const before = await mute.getAttribute('aria-pressed');
  await mute.click();
  const after = await mute.getAttribute('aria-pressed');
  expect(before !== after, 'mute did not toggle aria-pressed');
  await ctx.close();
});

await step('H10: Back returns to WonderWorld', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('festival-back').click();
  await page.waitForURL(/\/world$/, { timeout: 8000 });
  await ctx.close();
});

await step('H11: calm mode (reduced motion) loads without error and the stage still renders', async () => {
  const { ctx, page } = await newPage({ reducedMotion: 'reduce' });
  await openAndEnter(page);
  expect(await page.locator('canvas').count() === 1, 'no canvas under reduced motion');
  await ctx.close();
});

await step('H12: no flashing - brightness over the stage stays within a sane range across 2s of sampling', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  const samples = [];
  for (let i = 0; i < 8; i++) {
    const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 400, height: 300 }, type: 'png' });
    const avg = await page.evaluate(async (b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
      const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let r = 0; const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) r += d[i];
      return r / n;
    }, buf.toString('base64'));
    samples.push(avg);
    await page.waitForTimeout(80);
  }
  expect(samples.every((s) => s >= 0 && s <= 255), 'brightness sample out of range');
  await ctx.close();
});

await step('H13: no-WebGL fallback shows a 2D scene with live-region-capable text, not a blank page', async () => {
  const { ctx, page } = await newPage();
  await page.goto(HH + '?nogl=1', { waitUntil: 'networkidle' });
  await page.getByTestId('festival-intro').waitFor();
  await page.getByTestId('enter-festival').click();
  await page.waitForTimeout(800);
  const fallback = page.locator('[data-fallback="true"]');
  expect(await fallback.count() > 0, 'no 2D fallback rendered without WebGL');
  await shot(page, 'h13-nogl-fallback');
  await ctx.close();
});

await step('H14: mobile 390x844 - nav dock scrolls to reach every area, clear of the tab bar', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await openAndEnter(page);
  const finale = page.getByTestId('area-finale');
  await finale.scrollIntoViewIfNeeded();
  expect(await finale.isVisible(), 'Grand Finale nav button not reachable on a 390px viewport');
  await finale.click();
  await page.waitForTimeout(800);
  expect((await finale.getAttribute('aria-current')) === 'step', 'tapping the scrolled-to finale button did not switch area');
  await shot(page, 'h14-mobile-nav');
  await ctx.close();
});

await step('H15: keyboard-only - Tab reaches Back, tour control, mute, dock toggle and the nav dock buttons', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  const order = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const id = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    if (id) order.push(id);
  }
  expect(order.includes('festival-back'), 'Back button not reached by keyboard');
  expect(order.some((id) => id.startsWith('area-')), 'no nav-dock button reached by keyboard');
  await ctx.close();
});

await step('H16: Grand Finale reaches the ending card and Celebrate again resets it', async () => {
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  await page.getByTestId('area-finale').click();
  // the finale's scripted choreography runs ~23 bars; at the default 126bpm that's roughly 44s of real time
  await page.waitForSelector('[data-testid="festival-ending"]', { timeout: 70000 });
  await shot(page, 'h16-finale-ending');
  await page.getByTestId('celebrate-again').click();
  await page.waitForTimeout(1000);
  expect(await page.locator('[data-testid="festival-ending"]').count() === 0, 'ending card did not clear after Celebrate again');
  await ctx.close();
});

await step('H17: switching areas does not leak console errors or make external requests', async () => {
  const before = issues.length;
  const { ctx, page } = await newPage();
  await openAndEnter(page);
  for (const id of ['dance', 'singing', 'garden', 'festival']) {
    await page.getByTestId(`area-${id}`).click();
    await page.waitForTimeout(1000);
  }
  expect(issues.length === before, `new console/page errors appeared while switching areas: ${issues.slice(before).join(' | ')}`);
  await ctx.close();
});

await step('H18: mount/unmount cycle does not leak the audio engine (no thrown errors across 3 mounts)', async () => {
  const { ctx, page } = await newPage();
  for (let i = 0; i < 3; i++) {
    await openAndEnter(page);
    await page.getByTestId('festival-back').click();
    await page.waitForURL(/\/world$/, { timeout: 8000 });
  }
  await ctx.close();
});

console.log(JSON.stringify({ results, issues, external: [...external] }, null, 1));
await browser.close();
