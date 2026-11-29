// Browser tests for the shared world kit, run against the development harness (/dev/world-kit).
// Separate from scripts/e2e-smoke.mjs (the 56-step regression), which must stay exactly as it is.
// Usage:  BASE=http://localhost:5173 node scripts/e2e-foundation.mjs        (dev server, or a harness build served by vite preview)
//         ONLY="regex" limits the steps.   GPU=0 uses software WebGL (default is the real GPU).
// Results: .logs/e2e-foundation.json
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const HARNESS = `${BASE}/dev/world-kit`;
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/foundation', { recursive: true });
mkdirSync('.logs', { recursive: true });
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const softArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: process.env.GPU === '0' ? softArgs : gpuArgs });

const results = [];
const issues = [];
const external = new Set();

const seed = () => {
  localStorage.setItem('hw.e2e', '1');
  localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: '🦊', createdAt: 1, consentAt: 1 }]));
  localStorage.setItem('hw.v1.current', 'ex_f');
};

export async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...opts });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(`[console @${page.url()}] ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => issues.push(`[pageerror @${page.url()}] ${String(e).slice(0, 200)}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) external.add(u.slice(0, 140));
  });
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
  writeFileSync('.logs/e2e-foundation.json', JSON.stringify({ results, issues, external: [...external] }, null, 1));
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const near = (a, b, tol, what) => expect(Math.abs(a - b) <= tol, `${what}: expected ${b} (±${tol}), got ${a}`);
const shot = (page, n) => page.screenshot({ path: `e2e-screens/foundation/${n}.png` }).catch(() => {});

/** Scrolls the page so the stage shows progress p (0..1). Instant, so tests do not wait for smooth scrolling. */
async function scrollToProgress(page, p) {
  await page.evaluate((p) => {
    const stage = document.querySelector('.world-stage');
    const track = stage.parentElement;
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const range = track.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - top + p * range, behavior: 'instant' });
  }, p);
  await page.waitForTimeout(450);
}
const api = (page, fn) => page.evaluate((fn) => window.__hwHarness?.[fn](), fn);

async function openHarness(page, query = '') {
  await page.goto(HARNESS + query, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('harness-stage').waitFor();
  await page.waitForFunction(() => !!window.__hwHarness || document.querySelector('[data-testid=harness-stage]')?.getAttribute('data-fallback') === 'true');
  await page.waitForTimeout(700);
}

/* ====================== F-T3: scroll director, smoother, stage, CSS ====================== */
await step('F-T3 stage renders one canvas, pinned under the top bar, with the CSS variable matching the real top bar', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  expect((await page.getByTestId('harness-stage').getAttribute('data-fallback')) === 'false', 'harness fell back to 2D');
  expect((await page.locator('canvas').count()) === 1, 'expected exactly one canvas');
  const m = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Main"]').getBoundingClientRect();
    const st = document.querySelector('.world-stage').getBoundingClientRect();
    return { navH: nav.height, navBottom: nav.bottom, stageTop: st.top, stageH: st.height, vh: window.innerHeight, cssNav: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) };
  });
  near(m.navH, m.cssNav, 1.5, '--nav-h vs real top bar height');
  near(m.stageTop, m.navBottom, 1.5, 'stage top vs top bar bottom');
  near(m.stageH, m.vh - m.navBottom, 1.5, 'stage height');
  await shot(page, 'F-T3-desktop-start');
  await ctx.close();
});

await step('F-T3 progress follows the scroll and the chapter index changes only at the midpoints', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    await scrollToProgress(page, p);
    near(await api(page, 'progress'), p, 0.02, `progress at ${p}`);
  }
  // sweep up and down and record where the index flips; chapters sit at 0, 0.5, 1 so the midpoints are 0.25 and 0.75
  const flips = [];
  let prev = null;
  for (let k = 0; k <= 40; k++) {
    const p = k / 40;
    await scrollToProgress(page, p);
    const i = await api(page, 'index');
    if (prev !== null && i !== prev) flips.push({ at: p, from: prev, to: i });
    prev = i;
  }
  expect(flips.length === 2, `expected 2 index changes going down, got ${JSON.stringify(flips)}`);
  near(flips[0].at, 0.25, 0.06, 'first flip');
  near(flips[1].at, 0.75, 0.06, 'second flip');
  expect(flips.every((f) => f.to === f.from + 1), 'index must step by one');
  const label = await page.getByTestId('harness-chapter').innerText();
  expect(label === 'Third stop', `HUD label should follow the index, got "${label}"`);
  await scrollToProgress(page, 0);
  expect((await api(page, 'index')) === 0, 'index should return to 0');
  await ctx.close();
});

await step('F-T3 the smoothed progress trails the raw progress and catches up', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  await page.evaluate(() => {
    const stage = document.querySelector('.world-stage');
    const track = stage.parentElement;
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const range = track.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - top + 0.8 * range, behavior: 'instant' });
  });
  await page.waitForTimeout(60);
  const early = { raw: await api(page, 'progress'), smooth: await api(page, 'smooth') };
  expect(early.smooth < early.raw - 0.05, `smooth should lag right after a jump (raw ${early.raw}, smooth ${early.smooth})`);
  await page.waitForTimeout(1500);
  near(await api(page, 'smooth'), await api(page, 'progress'), 0.01, 'smooth after settling');
  await ctx.close();
});

await step('F-T3 goTo lands on each chapter (the same call the chapter controls will make)', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  for (const [i, p] of [[2, 1], [1, 0.5], [0, 0]]) {
    await page.evaluate((i) => window.__hwHarness.goTo(i), i);
    await page.waitForTimeout(1600);
    near(await api(page, 'progress'), p, 0.03, `progress after goTo(${i})`);
    expect((await api(page, 'index')) === i, `index after goTo(${i})`);
  }
  await ctx.close();
});

await step('F-T3 rendering pauses when the stage is scrolled away and resumes when it returns', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(700);
  const a = await api(page, 'frames');
  await page.waitForTimeout(900);
  const b = await api(page, 'frames');
  expect(b === a, `frames should stop while hidden (${a} -> ${b})`);
  await scrollToProgress(page, 0.3);
  await page.waitForTimeout(800);
  const c = await api(page, 'frames');
  expect(c > b + 10, `frames should resume when visible (${b} -> ${c})`);
  await ctx.close();
});

await step('F-T3 skip link is reachable by keyboard, becomes visible, and moves focus past the stage', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  let found = false;
  for (let k = 0; k < 40 && !found; k++) {
    await page.keyboard.press('Tab');
    found = await page.evaluate(() => document.activeElement?.classList.contains('world-skip'));
  }
  expect(found, 'skip link never received focus by Tab');
  const box = await page.evaluate(() => {
    const r = document.activeElement.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight };
  });
  expect(box.w > 60 && box.h >= 30 && box.x >= 0 && box.y >= 0 && box.x + box.w <= box.vw, `skip link not visible when focused ${JSON.stringify(box)}`);
  const sy = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  const where = await page.evaluate(() => ({ tag: document.activeElement?.tagName, inStage: !!document.activeElement?.closest('.world-stage'), below: document.activeElement?.getBoundingClientRect().top }));
  expect(!where.inStage, 'focus should leave the stage');
  expect(where.tag === 'DIV', `focus should land on the after-stage marker, got ${where.tag}`);
  void sy;
  await ctx.close();
});

await step('F-T3 without WebGL the stage shows the 2D fallback and no scroll track', async () => {
  const { ctx, page } = await newPage();
  await page.goto(HARNESS + '?nogl=1', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('harness-stage').waitFor();
  expect((await page.getByTestId('harness-stage').getAttribute('data-fallback')) === 'true', 'expected the fallback');
  expect((await page.locator('canvas').count()) === 0, 'no canvas expected');
  const h = await page.evaluate(() => ({ track: document.querySelector('.world-stage').parentElement.offsetHeight, vh: innerHeight }));
  expect(h.track < h.vh * 1.2, `no scroll track expected, track is ${h.track}px`);
  expect((await page.locator('a.world-skip').count()) === 1, 'skip link should still exist');
  await ctx.close();
});

await step('F-T3 mobile (390x844, touch): stage fills the area under the top bar and scroll drives progress', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await openHarness(page);
  expect((await page.getByTestId('harness-stage').getAttribute('data-fallback')) === 'false', 'harness fell back to 2D on mobile');
  const m = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Main"]').getBoundingClientRect();
    const st = document.querySelector('.world-stage').getBoundingClientRect();
    const track = document.querySelector('.world-stage').parentElement.offsetHeight;
    return { navBottom: nav.bottom, stageTop: st.top, stageH: st.height, vh: innerHeight, track, cssTabs: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabs-h')), tabs: document.querySelector('nav[aria-label="Quick navigation"]')?.getBoundingClientRect().height ?? 0 };
  });
  near(m.stageTop, m.navBottom, 1.5, 'stage top vs top bar bottom');
  near(m.stageH, m.vh - m.navBottom, 1.5, 'stage height');
  near(m.track, 2.4 * m.vh, m.vh * 0.02, 'mobile track height (240svh)');
  near(m.tabs, m.cssTabs, 2, '--tabs-h vs real bottom tab bar');
  for (const p of [0.5, 1]) {
    await scrollToProgress(page, p);
    near(await api(page, 'progress'), p, 0.02, `mobile progress at ${p}`);
  }
  await shot(page, 'F-T3-mobile-end');
  await ctx.close();
});

/* ============================== report ============================== */
await browser.close();
const failed = results.filter((r) => !r.ok);
const lines = results.map((r) => `${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`);
lines.push('', `steps: ${results.length}  passed: ${results.length - failed.length}  failed: ${failed.length}`);
lines.push(`console/page errors: ${issues.length}${issues.length ? '\n  ' + issues.slice(0, 6).join('\n  ') : ''}`);
lines.push(`external requests: ${external.size}${external.size ? '\n  ' + [...external].slice(0, 6).join('\n  ') : ''}`);
writeFileSync('.logs/e2e-foundation.txt', lines.join('\n'));
writeFileSync('.logs/e2e-foundation.json', JSON.stringify({ results, issues, external: [...external] }, null, 1));
console.log(lines.join('\n'));
process.exit(failed.length ? 1 : 0);
