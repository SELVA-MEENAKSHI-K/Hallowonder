// T4 evidence: the stations driver (WorldStage driver="steps"), run against the dev harness (/dev/world-kit?driver=steps).
// Usage:  BASE=http://localhost:5173 node scripts/check-steps.mjs        Results: .logs/check-steps.txt, pictures in e2e-screens/happyhaunts/
// The scroll driver is covered by scripts/e2e-foundation.mjs (31 steps), which must stay green.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const URL = `${BASE}/dev/world-kit?driver=steps`;
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/happyhaunts', { recursive: true });
mkdirSync('.logs', { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'] });
const out = [];
const issues = [];
const check = async (name, fn) => {
  try {
    const note = await fn();
    out.push(`PASS  ${name}${note ? ` (${note})` : ''}`);
  } catch (e) {
    out.push(`FAIL  ${name}: ${String(e.message).split('\n')[0].slice(0, 300)}`);
  }
};
const expect = (c, m) => {
  if (!c) throw new Error(m);
};

async function open(opts = {}, settings) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...opts });
  await ctx.addInitScript((s) => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
    if (s) localStorage.setItem('hw.v1.settings', JSON.stringify(s));
  }, settings);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => issues.push(String(e).slice(0, 200)));
  page.setDefaultTimeout(20000);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__hwHarness && window.__hwHarness.frames() > 30, null, { timeout: 30000 });
  return { ctx, page };
}
const api = (page, fn, ...a) => page.evaluate(([f, args]) => window.__hwHarness[f](...args), [fn, a]);
const cam = (page) => api(page, 'camera');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const { ctx, page } = await open();

await check('S1 starts at the first station, with no scroll track', async () => {
  expect((await api(page, 'index')) === 0, 'index is not 0');
  const h = await page.evaluate(() => {
    const t = document.querySelector('[data-chapter]');
    const stage = document.querySelector('.world-stage');
    return { track: t.offsetHeight, stage: stage.offsetHeight, vh: innerHeight };
  });
  expect(h.track <= h.stage + 2, `track ${h.track}px is taller than the stage ${h.stage}px`);
  return `track ${h.track}px, stage ${h.stage}px, window ${h.vh}px`;
});

await check('S2 Next moves one station: index, progress and the live region agree', async () => {
  await page.getByTestId('chapter-next').click();
  await page.waitForFunction(() => window.__hwHarness.index() === 1);
  const p = await api(page, 'progress');
  expect(Math.abs(p - 1 / 3) < 1e-6, `progress ${p}`);
  const live = await page.getByTestId('chapter-live').innerText();
  expect(/Second stop/.test(live), `live region says "${live}"`);
  return `progress ${p.toFixed(3)}`;
});

await check('S3 the camera glides there in about 0.7 s, without jumping', async () => {
  await page.getByTestId('chapter-prev').click();
  await page.waitForFunction(() => window.__hwHarness.index() === 0);
  await page.waitForTimeout(1600);
  const start = await cam(page);
  await page.getByTestId('chapter-next').click();
  const samples = [];
  let t0 = null;
  for (;;) {
    // one call reads everything, with the page's own clock, so the three values belong to the same instant
    const r = await page.evaluate(() => ({ now: performance.now(), c: window.__hwHarness.camera(), s: window.__hwHarness.smooth() }));
    t0 ??= r.now;
    samples.push({ t: r.now - t0, c: r.c, s: r.s });
    if (r.now - t0 > 1600) break;
    await page.waitForTimeout(16);
  }
  const end = samples[samples.length - 1];
  const target = 1 / 3;
  const first95 = samples.find((x) => Math.abs(target - x.s) < 0.05 * target);
  expect(first95, 'never came within 5% of the station');
  expect(first95.t > 250 && first95.t < 1100, `reached 95% after ${first95.t} ms`);
  // Each sample is a browser round trip, so the gaps vary. Two checks that do not depend on the gap:
  //  1. the smoothed progress never advances faster than the smoother allows over that gap (a jump would move all the way at once);
  //  2. the camera never moves away from where it is going (no overshoot, no bounce).
  const moved = dist(end.c, start);
  expect(moved > 3, 'the camera hardly moved');
  let worstRatio = 0;
  let longestGap = 0;
  let worstRetreat = 0;
  let worstAt = '';
  for (let i = 1; i < samples.length; i++) {
    const gap = (samples[i].t - samples[i - 1].t) / 1000;
    longestGap = Math.max(longestGap, gap);
    const remaining = target - samples[i - 1].s;
    if (remaining > 1e-4) {
      // What the smoother can cover in this gap. The progress only changes on frames, so the gap is rounded up by two frames (1/30 s).
      const allowed = remaining * (1 - Math.exp(-4.5 * (gap + 1 / 30)));
      const ratio = (samples[i].s - samples[i - 1].s) / Math.max(allowed, 1e-9);
      if (ratio > worstRatio) {
        worstRatio = ratio;
        worstAt = `sample ${i} of ${samples.length}, t=${Math.round(samples[i].t)}ms, gap ${Math.round(gap * 1000)}ms, remaining ${remaining.toFixed(4)}, moved ${(samples[i].s - samples[i - 1].s).toFixed(4)}, allowed ${allowed.toFixed(4)}`;
      }
    }
    worstRetreat = Math.max(worstRetreat, dist(samples[i].c, end.c) - dist(samples[i - 1].c, end.c));
  }
  expect(worstRatio < 1.15, `progress advanced ${worstRatio.toFixed(2)}x what the smoother allows in one sample (${worstAt})`);
  expect(worstRetreat < 0.35, `the camera moved ${worstRetreat.toFixed(2)} units away from its destination`);
  return `95% after ${first95.t} ms, moved ${moved.toFixed(1)} units, worst step ${worstRatio.toFixed(2)}x the smoother's limit, longest sample gap ${Math.round(longestGap * 1000)} ms`;
});

await check('S4 scrolling the page does not move the stations', async () => {
  const before = await api(page, 'index');
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  expect((await api(page, 'index')) === before, 'index changed with scrolling');
  expect(Math.abs((await api(page, 'progress')) - before / 3) < 1e-6, 'progress changed with scrolling');
});

await check('S5 the station dots, Previous and Next work and stop at the ends', async () => {
  await page.getByTestId('chapter-dot-fourth').click();
  await page.waitForFunction(() => window.__hwHarness.index() === 3);
  expect(await page.getByTestId('chapter-next').isDisabled(), 'Next is not disabled at the last station');
  await page.getByTestId('chapter-dot-first').click();
  await page.waitForFunction(() => window.__hwHarness.index() === 0);
  expect(await page.getByTestId('chapter-prev').isDisabled(), 'Previous is not disabled at the first station');
});

await check('S6 keyboard only: Tab to Next, Enter moves, the focus ring is visible', async () => {
  await page.getByTestId('chapter-next').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__hwHarness.index() === 1);
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement);
    return { outline: s.outlineStyle, w: parseFloat(s.outlineWidth), shadow: s.boxShadow };
  });
  expect((ring.outline !== 'none' && ring.w > 0) || ring.shadow !== 'none', `no visible focus ring: ${JSON.stringify(ring)}`);
});

await check('S7 asking for a station that does not exist lands on a real one', async () => {
  await api(page, 'goTo', 99);
  await page.waitForFunction(() => window.__hwHarness.index() === 3);
  await api(page, 'goTo', -5);
  await page.waitForFunction(() => window.__hwHarness.index() === 0);
  await api(page, 'goTo', Number.NaN);
  expect((await api(page, 'index')) === 0, 'NaN did not land on the first station');
});

for (const i of [0, 1, 2, 3]) {
  await api(page, 'goTo', i);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `e2e-screens/happyhaunts/t4-station-${i + 1}.png` });
}
out.push('INFO  pictures: e2e-screens/happyhaunts/t4-station-1..4.png');
await ctx.close();

{
  const c = await open({}, { sound: false, calmMotion: true, locale: 'en' });
  await check('S8 calm motion: the camera arrives at once, with no glide', async () => {
    await c.page.waitForTimeout(500);
    await c.page.getByTestId('chapter-next').click();
    await c.page.waitForFunction(() => window.__hwHarness.index() === 1);
    await c.page.waitForTimeout(200);
    const s = await api(c.page, 'smooth');
    expect(Math.abs(s - 1 / 3) < 1e-6, `smooth progress ${s} is not on the station after 200 ms`);
  });
  await c.ctx.close();
}

{
  const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await check('S9 mobile 390x844: Next works by tap and is at least 48 px tall', async () => {
    const box = await m.page.getByTestId('chapter-next').boundingBox();
    expect(box.height >= 47.5 && box.width >= 47.5, `target is ${box.width}x${box.height}`);
    await m.page.getByTestId('chapter-next').tap();
    await m.page.waitForFunction(() => window.__hwHarness.index() === 1);
    await m.page.waitForTimeout(1500);
    await m.page.screenshot({ path: 'e2e-screens/happyhaunts/t4-mobile-station-2.png' });
  });
  await m.ctx.close();
}

await check('S10 no console or page errors', async () => {
  expect(issues.length === 0, issues.slice(0, 3).join(' | '));
});
await browser.close();
const failed = out.filter((l) => l.startsWith('FAIL')).length;
out.push(`checks: ${out.filter((l) => /^(PASS|FAIL)/.test(l)).length}  failed: ${failed}`);
writeFileSync('.logs/check-steps.txt', out.join('\n'));
console.log(out.join('\n'));
process.exit(failed ? 1 : 0);
