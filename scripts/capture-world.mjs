// Captures screenshots and real renderer numbers (fps, draw calls, triangles) for the shared world kit.
// Usage:  BASE=http://localhost:4174 node scripts/capture-world.mjs     (serve a harness build: see .logs/perf.ps1)
//         GPU=0 uses software WebGL.   ROUTE=/dev/world-kit  QUERY="?cast=2&debug=1"
// Output: e2e-screens/foundation/perf-*.png and .logs/perf-world.json
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4174';
const ROUTE = process.env.ROUTE ?? '/dev/world-kit';
const QUERY = process.env.QUERY ?? '?cast=2&debug=1';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/foundation', { recursive: true });
mkdirSync('.logs', { recursive: true });
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const softArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: process.env.GPU === '0' ? softArgs : gpuArgs });

const issues = [];
const external = new Set();
const out = { base: BASE, gpu: process.env.GPU === '0' ? 'software' : 'real', profiles: {}, leak: null, silent: null, issues, external: [] };

const seed = () => {
  localStorage.setItem('hw.e2e', '1');
  localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
  localStorage.setItem('hw.v1.current', 'ex_f');
};

async function newPage(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(`[console] ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => issues.push(`[pageerror] ${String(e).slice(0, 200)}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) external.add(u.slice(0, 140));
  });
  page.setDefaultTimeout(20000);
  return { ctx, page };
}

async function scrollToProgress(page, p) {
  await page.evaluate((p) => {
    const stage = document.querySelector('.world-stage');
    const track = stage.parentElement;
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const range = track.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - top + p * range, behavior: 'instant' });
  }, p);
  await page.waitForTimeout(1200); // let the camera settle
}

/** Real fps: frames the renderer drew over two seconds. Also the worst frame cost seen in that window. */
async function measure(page) {
  await page.evaluate(() => window.__hwPerf?.reset());
  const a = await page.evaluate(() => ({ f: window.__hwPerf?.frames ?? 0, t: performance.now() }));
  await page.waitForTimeout(2000);
  const b = await page.evaluate(() => ({ f: window.__hwPerf?.frames ?? 0, t: performance.now(), p: window.__hwPerf ? { ...window.__hwPerf } : null }));
  const fps = ((b.f - a.f) / (b.t - a.t)) * 1000;
  return { fps: Math.round(fps * 10) / 10, calls: b.p?.maxCalls ?? -1, triangles: b.p?.maxTriangles ?? -1, geometries: b.p?.geometries ?? -1, textures: b.p?.textures ?? -1 };
}

async function open(page) {
  await page.goto(BASE + ROUTE + QUERY, { waitUntil: 'domcontentloaded' });
  await page.getByTestId(process.env.TESTID ?? 'harness-stage').waitFor();
  await page.waitForFunction(() => !!window.__hwPerf, null, { timeout: 15000 });
  await page.waitForTimeout(Number(process.env.WARMUP ?? 6000)); // the first seconds include shader compiles and text glyph generation
}

const profiles = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' },
};

for (const [name, opts] of Object.entries(profiles)) {
  const { ctx, page } = await newPage(opts);
  await ctx.addInitScript(seed);
  await open(page);
  const rows = [];
  for (const p of process.env.POINTS ? process.env.POINTS.split(',').map(Number) : [0, 0.25, 0.5, 0.75, 1, 0]) {
    await scrollToProgress(page, p);
    const m = await measure(page);
    rows.push({ progress: p, ...m });
    await page.screenshot({ path: `e2e-screens/foundation/perf-${name}-${Math.round(p * 100)}.png` }).catch(() => {});
  }
  out.profiles[name] = rows;
  await ctx.close();
}

// Leak check: mount the stage three times in one page (client-side route changes) and compare GPU resource counts.
{
  const { ctx, page } = await newPage(profiles.desktop);
  await ctx.addInitScript(seed);
  await open(page);
  const counts = [];
  for (let k = 0; k < 3; k++) {
    await page.waitForTimeout(1200);
    counts.push(await page.evaluate(() => ({ geometries: window.__hwPerf?.geometries ?? -1, textures: window.__hwPerf?.textures ?? -1 })));
    // leave the stage and come back without reloading the page
    await page.evaluate(() => {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForTimeout(800);
    const gone = await page.evaluate(() => !window.__hwPerf);
    await page.evaluate((u) => {
      history.pushState({}, '', u);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, ROUTE + QUERY);
    await page.waitForFunction(() => !!window.__hwPerf, null, { timeout: 15000 });
    counts[k].probeRemovedOnLeave = gone;
  }
  out.leak = { counts, stable: counts.every((c) => c.geometries <= counts[0].geometries && c.textures <= counts[0].textures) && counts[2].geometries === counts[1].geometries && counts[2].textures === counts[1].textures, probeRemovedOnLeave: counts.every((c) => c.probeRemovedOnLeave) };
  await ctx.close();
}

// The probe must stay silent without ?debug=1 and without the e2e flag.
{
  const { ctx, page } = await newPage(profiles.desktop);
  await ctx.addInitScript(() => {
    localStorage.removeItem('hw.e2e');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });
  await page.goto(BASE + ROUTE + '?cast=2', { waitUntil: 'domcontentloaded' });
  await page.getByTestId(process.env.TESTID ?? 'harness-stage').waitFor();
  if (!process.env.TESTID) await page.waitForFunction(() => !!window.__hwHarness);
  await page.waitForTimeout(1500);
  out.silent = await page.evaluate(() => typeof window.__hwPerf === 'undefined');
  await ctx.close();
}

out.external = [...external];
writeFileSync('.logs/perf-world.json', JSON.stringify(out, null, 1));

const B = { desktop: { calls: 150, tris: 300000 }, mobile: { calls: 90, tris: 150000 } };
const lines = [`base ${BASE}  gpu ${out.gpu}`];
let fail = 0;
for (const [name, rows] of Object.entries(out.profiles)) {
  for (const r of rows) {
    const ok = r.fps >= 55 && r.calls <= B[name].calls && r.triangles <= B[name].tris && r.calls >= 0;
    if (!ok) fail++;
    lines.push(`${ok ? 'PASS' : 'FAIL'} ${name.padEnd(7)} @${String(r.progress).padEnd(4)} fps ${String(r.fps).padStart(5)}  calls ${String(r.calls).padStart(4)}  tris ${String(r.triangles).padStart(7)}  geo ${r.geometries} tex ${r.textures}`);
  }
}
lines.push(`${out.leak.stable ? 'PASS' : 'FAIL'} leak: geometry/texture counts over 3 mounts ${JSON.stringify(out.leak.counts)}`);
lines.push(`${out.leak.probeRemovedOnLeave ? 'PASS' : 'FAIL'} probe removed when the stage unmounts`);
lines.push(`${out.silent ? 'PASS' : 'FAIL'} probe silent without ?debug=1`);
lines.push(`console issues: ${issues.length}  external requests: ${out.external.length}`);
issues.forEach((i) => lines.push('  ' + i));
out.external.forEach((u) => lines.push('  EXT ' + u));
if (!out.leak.stable || !out.leak.probeRemovedOnLeave || !out.silent) fail++;
writeFileSync('.logs/perf-world.txt', lines.join('\n'));
console.log(lines.join('\n'));
await browser.close();
process.exit(fail ? 1 : 0);
