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
  // sweep and record where the index flips; chapters sit at 0, 1/3, 2/3, 1 so the midpoints are 1/6, 1/2 and 5/6
  const flips = [];
  let prev = null;
  for (let k = 0; k <= 60; k++) {
    const p = k / 60;
    await scrollToProgress(page, p);
    const i = await api(page, 'index');
    if (prev !== null && i !== prev) flips.push({ at: p, from: prev, to: i });
    prev = i;
  }
  expect(flips.length === 3, `expected 3 index changes going down, got ${JSON.stringify(flips)}`);
  [1 / 6, 1 / 2, 5 / 6].forEach((mid, k) => near(flips[k].at, mid, 0.04, `flip ${k + 1}`));
  expect(flips.every((f) => f.to === f.from + 1), 'index must step by one');
  const label = await page.getByTestId('harness-chapter').innerText();
  expect(label === 'Fourth stop', `HUD label should follow the index, got "${label}"`);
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
  for (const [i, p] of [[3, 1], [2, 2 / 3], [1, 1 / 3], [0, 0]]) {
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

/* ====================== F-T4: camera hook ====================== */
// Same keyframes as HARNESS_KEYS in src/modules/dev/WorldKitHarness.tsx.
const KEYS = [
  { at: 0, pos: [1.6, 2.7, 9.6], look: [-0.2, 1.9, 0], fov: 48 },
  { at: 1 / 3, pos: [6.8, 2.3, 5.8], look: [-0.6, 1.8, -0.4], fov: 48 },
  { at: 2 / 3, pos: [-1, 6.6, 6.6], look: [0, 1.2, -0.5], fov: 54 },
  { at: 1, pos: [-6.6, 1.9, 4.6], look: [0.4, 1.8, -0.4], fov: 46 },
];
const FLY = [0.6, 1.7, 3.4];
const cam = (page) => api(page, 'camera');
const dist = (a, b) => Math.hypot(a.x - b[0], a.y - b[1], a.z - b[2]);
const distC = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const CALM = { reducedMotion: 'reduce' };

await step('F-T4 camera passes exactly through every keyframe, facing the look-at target (calm mode)', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  expect(await page.evaluate(() => document.documentElement.classList.contains('calm')), 'calm class expected');
  for (const k of KEYS) {
    await scrollToProgress(page, k.at);
    const c = await cam(page);
    expect(dist(c, k.pos) < 0.05, `position at ${k.at.toFixed(2)}: got ${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)} want ${k.pos}`);
    near(c.fov, k.fov, 0.05, `fov at ${k.at.toFixed(2)}`);
    const dx = k.look[0] - k.pos[0], dy = k.look[1] - k.pos[1], dz = k.look[2] - k.pos[2];
    const len = Math.hypot(dx, dy, dz);
    expect(Math.hypot(c.dx - dx / len, c.dy - dy / len, c.dz - dz / len) < 0.02, `facing at ${k.at.toFixed(2)}`);
  }
  await shot(page, 'F-T4-chapter-3');
  await ctx.close();
});

await step('F-T4 camera moves in small steps and slows to a stop on each chapter (calm mode)', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  const pts = [];
  for (let k = 0; k <= 100; k++) {
    await scrollToProgress(page, k / 100);
    pts.push(await cam(page));
  }
  let biggest = 0;
  for (let k = 1; k < pts.length; k++) biggest = Math.max(biggest, distC(pts[k], pts[k - 1]));
  expect(biggest < 0.8, `biggest step between scroll steps was ${biggest.toFixed(3)} units`);
  // 0.01 of progress: arriving at chapter 1/3 (steps 32 to 33) versus the middle of that segment (steps 16 to 17)
  const arrive = distC(pts[33], pts[32]);
  const mid = distC(pts[17], pts[16]);
  expect(arrive < mid, `should slow into a chapter (arrive ${arrive.toFixed(3)} vs mid ${mid.toFixed(3)})`);
  await ctx.close();
});

await step('F-T4 idle drift and mouse parallax run normally and are absent in calm mode', async () => {
  const run = async (opts) => {
    const { ctx, page } = await newPage(opts);
    await openHarness(page);
    await scrollToProgress(page, 0);
    await page.waitForTimeout(600);
    const a = await cam(page);
    await page.waitForTimeout(1500);
    const b = await cam(page);
    await page.mouse.move(40, 450);
    await page.waitForTimeout(1400);
    const left = await cam(page);
    await page.mouse.move(1400, 450);
    await page.waitForTimeout(1400);
    const right = await cam(page);
    await ctx.close();
    return { drift: distC(a, b), swing: Math.abs(right.x - left.x) };
  };
  const normal = await run({});
  expect(normal.drift > 0.01, `idle drift expected, moved ${normal.drift.toFixed(4)}`);
  expect(normal.swing > 0.5 && normal.swing < 2.6, `parallax swing expected between 0.5 and 2.6, got ${normal.swing.toFixed(3)}`);
  const calm = await run(CALM);
  expect(calm.drift < 1e-4, `calm mode must not drift, moved ${calm.drift}`);
  expect(calm.swing < 1e-4, `calm mode must not parallax, swing ${calm.swing}`);
});

await step('F-T4 override glides to the pose, returns to the rail, and applies instantly in calm mode', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  await scrollToProgress(page, 0);
  await page.waitForTimeout(700);
  const start = await cam(page);
  const full = dist(start, FLY);
  await page.getByTestId('harness-fly').click();
  await page.waitForTimeout(160);
  const mid = await cam(page);
  const travelled = distC(mid, start);
  expect(travelled > 0.2 && travelled < full * 0.9, `should be gliding (travelled ${travelled.toFixed(2)} of ${full.toFixed(2)})`);
  await page.waitForTimeout(3200);
  expect(dist(await cam(page), FLY) < 0.1, 'should arrive at the override pose');
  await page.getByTestId('harness-fly').click();
  await page.mouse.move(720, 450); // the click left the pointer at the button, which parallax correctly follows; centre it for a clean rail reading
  await page.waitForTimeout(3600);
  const back = dist(await cam(page), KEYS[0].pos);
  expect(back < 0.3, `should return to the rail (within idle drift), but is ${back.toFixed(3)} units away`);
  await ctx.close();

  const calm = await newPage(CALM);
  await openHarness(calm.page);
  await scrollToProgress(calm.page, 0);
  await calm.page.getByTestId('harness-fly').click();
  await calm.page.waitForTimeout(200);
  expect(dist(await cam(calm.page), FLY) < 0.05, 'calm mode: override should apply instantly');
  await calm.page.getByTestId('harness-fly').click();
  await calm.page.waitForTimeout(200);
  expect(dist(await cam(calm.page), KEYS[0].pos) < 0.05, 'calm mode: return should be instant');
  await calm.ctx.close();
});

await step('F-T4 portrait screens get a wider field of view', async () => {
  const wide = await newPage(CALM);
  await openHarness(wide.page);
  near((await cam(wide.page)).fov, KEYS[0].fov, 0.05, 'desktop fov');
  await wide.ctx.close();
  const tall = await newPage({ ...CALM, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await openHarness(tall.page);
  near((await cam(tall.page)).fov, KEYS[0].fov + 12, 0.05, 'portrait fov (first stop + 12)');
  await tall.ctx.close();
});

/* ====================== F-T5: atmosphere and effects ====================== */
/** Average colour (0..255) of a screenshot region of the page, measured by decoding the image in the browser. */
async function avgColor(page, clip) {
  const buf = await page.screenshot({ clip, type: 'png' });
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let r = 0, gr = 0, b = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      gr += d[i + 1];
      b += d[i + 2];
    }
    return [r / n, gr / n, b / n];
  }, buf.toString('base64'));
}
const colorDist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const SKY = { x: 520, y: 70, width: 400, height: 110 }; // upper middle of the 1440x900 stage: sky, away from the HUD badge

await step('F-T5 sky changes between the four chapters and blends smoothly between them (calm mode)', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  const at = [];
  for (const k of KEYS) {
    await scrollToProgress(page, k.at);
    await page.waitForTimeout(300);
    at.push(await avgColor(page, SKY));
    await shot(page, `F-T5-chapter-${at.length}`);
  }
  for (let i = 1; i < at.length; i++) expect(colorDist(at[i], at[i - 1]) > 40, `sky at chapter ${i + 1} should differ from chapter ${i} (distance ${colorDist(at[i], at[i - 1]).toFixed(1)})`);
  // halfway between chapters 1 and 2 the sky is neither of them, and sits between them
  await scrollToProgress(page, 1 / 6);
  await page.waitForTimeout(300);
  const mid = await avgColor(page, SKY);
  const total = colorDist(at[0], at[1]);
  const d0 = colorDist(mid, at[0]);
  const d1 = colorDist(mid, at[1]);
  expect(d0 > 8 && d1 > 8, `halfway sky should be a blend (distances ${d0.toFixed(1)} and ${d1.toFixed(1)})`);
  expect(d0 < total * 1.1 && d1 < total * 1.1, `halfway sky should lie between the two (total ${total.toFixed(1)}, got ${d0.toFixed(1)}/${d1.toFixed(1)})`);
  await ctx.close();
});

await step('F-T5 effects composer mounts on high and medium tiers and is absent on the low tier', async () => {
  const hi = await newPage(CALM);
  await openHarness(hi.page);
  const tier = await hi.page.evaluate(() => document.querySelector('[data-post]')?.getAttribute('data-post'));
  expect(tier === 'true', `default tier should mount the effects (data-post=${tier})`);
  await hi.ctx.close();
  const low = await newPage(CALM);
  await openHarness(low.page, '?quality=low');
  expect((await low.page.evaluate(() => document.querySelector('[data-post]')?.getAttribute('data-post'))) === 'false', 'low tier must not mount the composer');
  expect((await low.page.getByTestId('harness-stage').getAttribute('data-fallback')) === 'false', 'low tier should still render 3D');
  const f0 = await api(low.page, 'frames');
  await low.page.waitForTimeout(800);
  expect((await api(low.page, 'frames')) > f0 + 10, 'low tier should keep rendering');
  await shot(low.page, 'F-T5-low-tier');
  await low.ctx.close();
});

await step('F-T5 a still scene does not flash: brightness stays steady for four seconds', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  await scrollToProgress(page, 0.5);
  await page.mouse.move(720, 450);
  await page.waitForTimeout(800);
  const L = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 4000) L.push(lum(await avgColor(page, { x: 320, y: 150, width: 800, height: 500 })));
  const mean = L.reduce((a, b) => a + b, 0) / L.length;
  let worst = 0;
  for (let i = 1; i < L.length; i++) worst = Math.max(worst, Math.abs(L[i] - L[i - 1]) / Math.max(mean, 1));
  expect(L.length >= 12, `expected at least 12 samples, got ${L.length}`);
  expect(worst < 0.05, `brightness changed by ${(worst * 100).toFixed(1)}% between samples (limit 5%)`);
  await ctx.close();
});

/* ====================== F-T6: accessibility components ====================== */
async function tabTo(page, testId, { max = 80, shift = false } = {}) {
  for (let k = 0; k < max; k++) {
    await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
    if (await page.evaluate((id) => document.activeElement?.getAttribute('data-testid') === id, testId)) return;
  }
  throw new Error(`could not reach "${testId}" with the keyboard`);
}
const activeId = (page) => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null);
const NAMES = ['first', 'second', 'third', 'fourth'];

await step('F-T6 chapter controls work from the keyboard alone and announce each chapter', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  expect(await page.getByTestId('chapter-prev').isDisabled(), 'Previous must be disabled on the first chapter');
  await tabTo(page, 'chapter-next');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect((await api(page, 'index')) === 1, 'Next should go to chapter 2');
  expect((await page.getByTestId('chapter-live').innerText()) === 'Second stop', 'live region should announce the chapter');
  expect((await page.getByTestId('chapter-dot-second').getAttribute('aria-current')) === 'step', 'current dot needs aria-current');
  expect((await page.getByTestId('chapter-dot-first').getAttribute('aria-current')) === null, 'other dots must not be current');
  expect((await page.getByTestId('chapter-label').innerText()) === 'Second stop', 'visible label should follow');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect((await api(page, 'index')) === 2, 'Next again should go to chapter 3');
  await tabTo(page, 'chapter-prev', { shift: true, max: 12 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect((await api(page, 'index')) === 1, 'Previous should go back to chapter 2');
  await tabTo(page, 'chapter-dot-fourth');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect((await api(page, 'index')) === 3, 'a chapter dot should jump straight to its chapter');
  expect(await page.getByTestId('chapter-next').isDisabled(), 'Next must be disabled on the last chapter');
  for (const [i, n] of NAMES.entries()) expect((await page.getByTestId(`chapter-dot-${n}`).getAttribute('aria-label')) === ['First stop', 'Second stop', 'Third stop', 'Fourth stop'][i], `dot ${n} needs its accessible name`);
  await ctx.close();
});

await step('F-T6 every control is at least 48 px tall; chapter buttons are at least 32 px wide with 8 px gaps (desktop and mobile)', async () => {
  for (const opts of [{}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]) {
    const { ctx, page } = await newPage(opts);
    await openHarness(page);
    await page.getByTestId('dock-toggle').click();
    const m = await page.evaluate(() => {
      const boxes = (sel) => [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(); return { h: r.height, w: r.width, x: r.x, id: e.getAttribute('data-testid') || e.textContent.trim().slice(0, 20) }; });
      const controls = boxes('[data-testid=chapter-nav] button, [data-testid=dock-toggle], [data-testid=dock-panel] button, [data-testid=harness-fly]');
      const dots = boxes('[data-testid^=chapter-dot-]').sort((a, b) => a.x - b.x);
      return { controls, dots };
    });
    const label = opts.isMobile ? 'mobile' : 'desktop';
    expect(m.controls.length >= 10, `${label}: expected at least 10 controls, found ${m.controls.length}`);
    for (const c of m.controls) expect(c.h >= 47.5, `${label}: control "${c.id}" is only ${c.h.toFixed(1)}px tall`);
    for (const d of m.dots) expect(d.w >= 31.5, `${label}: dot ${d.id} is only ${d.w.toFixed(1)}px wide`);
    for (let i = 1; i < m.dots.length; i++) expect(m.dots[i].x - (m.dots[i - 1].x + m.dots[i - 1].w) >= 7.5, `${label}: dots ${i} and ${i + 1} are closer than 8px`);
    await ctx.close();
  }
});

await step('F-T6 the dock offers exactly the touchable objects, focus highlights the object, and Enter performs the action', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  await tabTo(page, 'dock-toggle');
  expect((await page.getByTestId('dock-toggle').getAttribute('aria-expanded')) === 'false', 'dock should start closed');
  await page.keyboard.press('Enter');
  expect((await page.getByTestId('dock-toggle').getAttribute('aria-expanded')) === 'true', 'Enter should open the dock');
  const pick = (await api(page, 'pickables')).sort();
  const dock = (await page.locator('[data-testid^="dock-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).filter((t) => t !== 'dock-toggle' && t !== 'dock-panel').map((t) => t.replace('dock-', '')).sort();
  expect(pick.length === 4, `expected 4 touchable objects, found ${JSON.stringify(pick)}`);
  expect(JSON.stringify(pick) === JSON.stringify(dock), `dock actions ${JSON.stringify(dock)} must equal touchable objects ${JSON.stringify(pick)}`);
  const names = await page.locator('[data-testid^="dock-"]:not([data-testid="dock-toggle"]):not([data-testid="dock-panel"])').evaluateAll((els) => els.map((e) => e.textContent.trim()));
  expect(names.every((n) => n.length > 3) && new Set(names).size === names.length, `dock items need unique accessible names: ${JSON.stringify(names)}`);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150); // the 3D side of React commits a moment after the DOM
  expect((await api(page, 'highlighted')) === 'cube', `focusing the first item should highlight the cube (focused: ${await activeId(page)}, highlighted: ${await api(page, 'highlighted')})`);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);
  expect((await api(page, 'highlighted')) === 'orb-gold', `focusing the next item should move the highlight (focused: ${await activeId(page)}, highlighted: ${await api(page, 'highlighted')})`);
  await page.keyboard.press('Enter');
  expect((await page.getByTestId('harness-picked').innerText()).includes('orb-gold'), 'Enter on a dock item should perform its action');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);
  expect((await api(page, 'highlighted')) === null, `tabbing out of the dock should clear the highlight (focused: ${await activeId(page)})`);
  await ctx.close();
});

await step('F-T6 touching real 3D objects works: pointer cursor, highlight, click action, and the cursor resets', async () => {
  const { ctx, page } = await newPage(CALM);
  await openHarness(page);
  await page.waitForTimeout(500);
  for (const id of ['cube', 'orb-gold', 'orb-pink', 'orb-mint']) {
    const p = await page.evaluate((id) => window.__hwHarness.screenOf(id), id);
    expect(p && p.x > 260 && p.x < 1380 && p.y > 140 && p.y < 880, `${id} should be on screen, got ${JSON.stringify(p)}`);
    await page.mouse.move(p.x, p.y);
    await page.waitForTimeout(150);
    expect((await page.evaluate(() => document.body.style.cursor)) === 'pointer', `${id}: cursor should be a pointer on hover`);
    expect((await api(page, 'highlighted')) === id, `${id}: should highlight on hover`);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(150);
    expect((await page.getByTestId('harness-picked').innerText()).includes(id), `${id}: click should perform its action`);
    await page.mouse.move(720, 840);
    await page.waitForTimeout(150);
    expect((await page.evaluate(() => document.body.style.cursor)) === '', `${id}: cursor should reset when leaving`);
    expect((await api(page, 'highlighted')) === null, `${id}: highlight should clear when leaving`);
  }
  await shot(page, 'F-T6-desktop-chapter-1');
  await ctx.close();
});

await step('F-T6 text on the dark panels meets 4.5:1 contrast even over a white sky', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page);
  await page.getByTestId('dock-toggle').click();
  const res = await page.evaluate(() => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const out = {};
    const panel = document.querySelector('[data-testid=chapter-nav]');
    const [r, g, b, a = 1] = parse(getComputedStyle(panel).backgroundColor);
    // worst case: the translucent panel sits on pure white
    const bg = [r, g, b].map((c) => c * a + 255 * (1 - a));
    const Lbg = L(...bg);
    const ratio = (rgb) => { const Lt = L(...rgb); const [hi, lo] = Lt > Lbg ? [Lt, Lbg] : [Lbg, Lt]; return (hi + 0.05) / (lo + 0.05); };
    out.white = ratio([255, 255, 255]);
    out.lavender = ratio([185, 164, 255]);
    out.gold = ratio([255, 210, 74]);
    out.alpha = a;
    return out;
  });
  expect(res.white >= 4.5, `white on the panel over white: ${res.white.toFixed(2)}:1`);
  expect(res.lavender >= 4.5, `lavender on the panel over white: ${res.lavender.toFixed(2)}:1`);
  expect(res.gold >= 4.5, `gold on the panel over white: ${res.gold.toFixed(2)}:1`);
  await ctx.close();
});

await step('F-T6 mobile: chapter controls sit above the bottom tab bar and can be tapped', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await openHarness(page);
  const m = await page.evaluate(() => {
    const nav = document.querySelector('[data-testid=chapter-nav]').getBoundingClientRect();
    const tabs = document.querySelector('nav[aria-label="Quick navigation"]').getBoundingClientRect();
    return { navBottom: nav.bottom, navLeft: nav.left, navRight: nav.right, tabsTop: tabs.top, vw: innerWidth };
  });
  expect(m.navBottom <= m.tabsTop - 4, `chapter controls (${m.navBottom.toFixed(0)}) must end above the tab bar (${m.tabsTop.toFixed(0)})`);
  expect(m.navLeft >= 0 && m.navRight <= m.vw, `chapter controls must fit the width (${m.navLeft.toFixed(0)}..${m.navRight.toFixed(0)} of ${m.vw})`);
  await page.getByTestId('chapter-next').tap();
  await page.waitForTimeout(1800);
  expect((await api(page, 'index')) === 1, 'tapping Next should move to chapter 2');
  await shot(page, 'F-T6-mobile-chapter-2');
  await ctx.close();
});

/* ====================== F-T7: Fredoka and 3D sign text ====================== */
await step('F-T7 Fredoka loads from local files only, on the real site and in a 3D sign, with no font CDN', async () => {
  const { ctx, page } = await newPage();
  const outside = [];
  const fontFiles = [];
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push(u);
    if (/\/fonts\//.test(u)) fontFiles.push(u.split('/fonts/')[1]);
  });
  await page.goto(BASE + '/world', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await page.waitForFunction(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Fredoka' && f.status === 'loaded'), null, { timeout: 15000 });
  const fam = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily);
  expect(/Fredoka/.test(fam), `h1 should use Fredoka, got ${fam}`);
  const btnFam = await page.evaluate(() => getComputedStyle(document.querySelector('.btn') ?? document.body).fontFamily);
  expect(/Fredoka/.test(btnFam), `buttons should use Fredoka, got ${btnFam}`);
  expect(fontFiles.some((f) => f.endsWith('.woff2')), `a Fredoka .woff2 file should have been requested, saw ${JSON.stringify(fontFiles)}`);
  await openHarness(page);
  await page.waitForTimeout(2500);
  expect(fontFiles.some((f) => f.endsWith('.woff')), `the 3D sign should request the local .woff file, saw ${JSON.stringify(fontFiles)}`);
  expect(outside.length === 0, `no request may leave the site, saw ${JSON.stringify(outside.slice(0, 3))}`);
  await shot(page, 'F-T7-sign-harness');
  await ctx.close();
});

await step('F-T7 no horizontal overflow and no clipped top-bar buttons on real pages at six desktop widths', async () => {
  const { ctx, page } = await newPage();
  const routes = ['/world', '/happyhaunts', '/kindness', '/wonderfest', '/dreamland/world/london'];
  const bad = [];
  for (const w of [1024, 1280, 1366, 1440, 1536, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const r of routes) {
      await page.goto(BASE + r, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { level: 1 }).first().waitFor();
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => {
        const right = (sel) => document.querySelector(sel)?.getBoundingClientRect().right ?? 0;
        return { over: document.documentElement.scrollWidth - innerWidth, gear: right('button[aria-label="Settings"]'), who: right('button[aria-label^="Explorer menu"]'), vw: innerWidth };
      });
      if (m.over > 2) bad.push(`${r} @${w}: overflow ${m.over}px`);
      if (m.gear > m.vw || m.who > m.vw) bad.push(`${r} @${w}: top-bar button clipped (gear ${m.gear.toFixed(0)}, explorer ${m.who.toFixed(0)} of ${m.vw})`);
    }
  }
  expect(bad.length === 0, bad.slice(0, 4).join(' | '));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/happyhaunts');
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await page.waitForTimeout(1500);
  await shot(page, 'F-T7-real-happyhaunts-desktop');
  await page.goto(BASE + '/world');
  await page.waitForTimeout(2500);
  await shot(page, 'F-T7-real-hub-desktop');
  await ctx.close();
});

await step('F-T7 headings and buttons in Tamil still render (Fredoka is Latin-only, so the system font takes over)', async () => {
  const { ctx, page } = await newPage();
  await page.addInitScript(() => localStorage.setItem('hw.v1.settings', JSON.stringify({ sound: false, calmMotion: false, locale: 'ta' })));
  await page.goto(BASE + '/world', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  const lang = await page.evaluate(() => document.documentElement.lang);
  expect(lang === 'ta', `html lang should be ta, got ${lang}`);
  const fam = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily);
  expect(/system-ui|Segoe UI|Trebuchet/.test(fam), `the stack must keep system fallbacks for scripts Fredoka lacks, got ${fam}`);
  await ctx.close();
});

/* ====================== F-T8: cast ====================== */
const actors = (page) => page.evaluate(() => window.__hwHarness.actors());
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

await step('F-T8 starter friends walk around the cube, turn to face where they go, and wave when they stop', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page, '?cast=2');
  await page.waitForTimeout(600);
  const first = await actors(page);
  expect(first.length === 2, `expected 2 actors, got ${first.length}`);
  expect(first.every((a) => a.id.startsWith('starter:')), `with no saved characters the cast should be the starter friends: ${first.map((a) => a.id)}`);
  const seen = new Map(first.map((a) => [a.id, { moved: 0, paused: 0, waved: 0, wavedWhileWalking: 0, maxR: 0, prev: a, headings: new Set() }]));
  for (let k = 0; k < 80; k++) {
    await page.waitForTimeout(120);
    for (const a of await actors(page)) {
      const s = seen.get(a.id);
      const step = d2(a, s.prev);
      if (step > 0.004) s.moved += step;
      else s.paused++;
      if (a.waving) s.waved++;
      if (a.waving && step > 0.004) s.wavedWhileWalking++;
      s.maxR = Math.max(s.maxR, Math.hypot(a.x, a.z));
      s.headings.add(Math.round(a.heading * 4));
      s.prev = a;
    }
  }
  for (const [id, s] of seen) {
    expect(s.moved > 3, `${id} should walk (moved ${s.moved.toFixed(2)} units)`);
    expect(s.paused >= 3, `${id} should stand still at waypoints (paused in ${s.paused} samples)`);
    expect(s.waved >= 3, `${id} should wave while standing (waved in ${s.waved} samples)`);
    expect(s.wavedWhileWalking <= 3, `${id} must not wave while walking (${s.wavedWhileWalking} samples)`);
    expect(s.maxR < 4.4, `${id} should stay on its route near the cube (max radius ${s.maxR.toFixed(2)})`);
    expect(s.headings.size >= 4, `${id} should turn as it walks round the route (${s.headings.size} distinct headings)`);
  }
  await shot(page, 'F-T8-cast-walking');
  await ctx.close();
});

await step('F-T8 actors beyond the tier cap are drawn still and do not walk (6 on high, 2 on low)', async () => {
  for (const [q, animated] of [['', 6], ['&quality=low', 2]]) {
    const { ctx, page } = await newPage();
    await openHarness(page, `?cast=7${q}`);
    await page.waitForTimeout(800);
    const a0 = await actors(page);
    expect(a0.length === 7, `${q || 'default tier'}: expected 7 actors, got ${a0.length}`);
    await page.waitForTimeout(2500);
    const a1 = await actors(page);
    const still = a1.filter((a) => a.still);
    expect(still.length === 7 - animated, `${q || 'default tier'}: expected ${7 - animated} still actors, got ${still.length}`);
    for (const a of a1) {
      const before = a0.find((x) => x.id === a.id);
      const moved = d2(a, before);
      if (a.still) expect(moved < 0.001, `${q || 'default tier'}: still actor ${a.id} moved ${moved.toFixed(3)}`);
      else expect(moved > 0.3 || a.waving, `${q || 'default tier'}: animated actor ${a.id} should be walking or waving`);
    }
    if (!q) await shot(page, 'F-T8-cast-seven');
    await ctx.close();
  }
});

await step('F-T8 saved characters and family members are the cast (broken records get defaults), and starters step aside', async () => {
  const { ctx, page } = await newPage();
  await page.addInitScript(() => {
    const chars = [
      { id: 'saved-1', name: 'Boo', species: 'ghost', color: '#ffffff', accent: '#7c4dff', costume: 'none', accessory: 'none', expression: 'happy', animation: 'wave', personality: 'x', catchphrase: 'y', createdAt: 1, updatedAt: 1 },
      { id: 'saved-2', name: 'Broken', species: 'banana', color: '', expression: 99, animation: 'moonwalk' }, // corrupt record: must not crash the scene
    ];
    const fam = [{ id: 'fam-1', name: 'F', motto: '', homeStyle: 'cottage', homeColor: '#fff', homeLocation: 'x', activitiesDone: [], createdAt: 1, updatedAt: 1, members: [{ id: 'mem-1', name: 'Papa', role: 'parent', trait: 't', color: '#ff8a1f', species: 'pumpkin' }] }];
    localStorage.setItem('hw.v1.ex_f.characters', JSON.stringify(chars));
    localStorage.setItem('hw.v1.ex_f.families', JSON.stringify(fam));
  });
  await openHarness(page, '?cast=7');
  await page.waitForTimeout(800);
  const ids = (await actors(page)).map((a) => a.id).sort();
  expect(JSON.stringify(ids) === JSON.stringify(['mem-1', 'saved-1', 'saved-2']), `cast should be the saved data, got ${JSON.stringify(ids)}`);
  expect(!ids.some((i) => i.startsWith('starter:')), 'starter friends must step aside once the explorer has friends');
  await shot(page, 'F-T8-cast-saved');
  await ctx.close();
});

await step('F-T8 calm motion keeps actors walking, but more slowly', async () => {
  const measure = async (opts) => {
    const { ctx, page } = await newPage(opts);
    await openHarness(page, '?cast=1');
    await page.waitForTimeout(400);
    let walked = 0;
    let prev = (await actors(page))[0];
    for (let k = 0; k < 25; k++) {
      await page.waitForTimeout(100);
      const a = (await actors(page))[0];
      const step = d2(a, prev);
      if (step < 0.5) walked += step;
      prev = a;
    }
    await ctx.close();
    return walked;
  };
  const normal = await measure({});
  const calm = await measure(CALM);
  expect(normal > 0.5, `normal actor should walk (${normal.toFixed(2)})`);
  expect(calm > 0.1, `calm actor should still walk (${calm.toFixed(2)})`);
  expect(calm < normal * 0.75, `calm actor should be slower (calm ${calm.toFixed(2)} vs normal ${normal.toFixed(2)})`);
});

/* ============================== report ============================== */
/* ====================== F-T9: performance probe ====================== */
await step('F-T9 the probe reports real numbers with the debug flag, counts one whole frame, and stays still while paused', async () => {
  const { ctx, page } = await newPage();
  await openHarness(page, '?debug=1&cast=2');
  const a = await page.evaluate(() => ({ ...window.__hwPerf }));
  expect(a.calls > 5 && a.triangles > 500, `probe numbers look empty: ${JSON.stringify(a)}`);
  expect(a.geometries > 0 && a.textures > 0, 'probe should count geometries and textures');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  // scroll the whole track out of view: drawing must stop, so the frame counter stops
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(900);
  const f1 = await page.evaluate(() => window.__hwPerf.frames);
  await page.waitForTimeout(800);
  const f2 = await page.evaluate(() => window.__hwPerf.frames);
  expect(f2 - f1 <= 2, `frames kept advancing while paused (${f1} -> ${f2})`);
  await ctx.close();
});

await step('F-T9 without the debug flag the probe publishes nothing', async () => {
  const { ctx, page } = await newPage();
  await ctx.addInitScript(() => localStorage.removeItem('hw.e2e'));
  await page.addInitScript(() => localStorage.removeItem('hw.e2e'));
  await openHarness(page, '?cast=2');
  const silent = await page.evaluate(() => typeof window.__hwPerf === 'undefined');
  expect(silent, 'window.__hwPerf exists without ?debug=1');
  await ctx.close();
});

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
