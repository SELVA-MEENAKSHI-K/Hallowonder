// Browser tests for WonderWorld (module 01), the `/world` village journey.
// Separate from scripts/e2e-smoke.mjs (the 56-step regression) and scripts/e2e-foundation.mjs (the world kit).
// Usage:  BASE=http://localhost:5173 node scripts/e2e-wonderworld.mjs      (dev server, or `vite preview` on 4173)
//         ONLY="regex" limits the steps.   GPU=0 uses software WebGL (default is the real GPU).
// Results: .logs/e2e-wonderworld.json and .logs/e2e-wonderworld.txt, screenshots in e2e-screens/wonderworld/
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const WORLD = `${BASE}/world`;
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/wonderworld', { recursive: true });
mkdirSync('.logs', { recursive: true });
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const softArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: process.env.GPU === '0' ? softArgs : gpuArgs });

const results = [];
const issues = [];
const external = new Set();
const IDS = ['happyhaunts', 'families', 'dreamland', 'kindness', 'studio', 'memory', 'wonderfest'];
const NAMES = { happyhaunts: 'HappyHaunts', families: 'PumpkinFamilies', dreamland: 'Dreamland Explorer', kindness: 'Kindness Carnival', studio: 'Imagination Studio', memory: 'Memory Garden', wonderfest: 'WonderFest' };
const PATHS = { happyhaunts: '/happyhaunts', families: '/families', dreamland: '/dreamland', kindness: '/kindness', studio: '/studio', memory: '/memory', wonderfest: '/wonderfest' };
const CALM = { reducedMotion: 'reduce' };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };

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
  writeFileSync('.logs/e2e-wonderworld.json', JSON.stringify({ results, issues, external: [...external] }, null, 1));
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const shot = (page, n) => page.screenshot({ path: `e2e-screens/wonderworld/${n}.png` }).catch(() => {});
const api = (page, fn, ...a) => page.evaluate(([fn, a]) => window.__hwWorld?.[fn](...a), [fn, a]);

async function openWorld(page, query = '') {
  await page.goto(WORLD + query, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('hub-scene').waitFor();
  await page.waitForFunction(() => !!window.__hwWorld || document.querySelector('[data-testid=hub-scene]')?.getAttribute('data-fallback') === 'true');
  await page.waitForTimeout(900);
}

/** Scrolls the page so the stage shows progress p (0..1). Instant, so tests do not wait for smooth scrolling. */
async function scrollToProgress(page, p) {
  await page.evaluate((p) => {
    const stage = document.querySelector('.world-stage');
    const track = stage.parentElement;
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const range = track.offsetHeight - stage.offsetHeight;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - top + p * range, behavior: 'instant' });
  }, p);
  await page.waitForTimeout(1300);
}

/** Average colour (0..255) of a region of the page, by decoding a screenshot in the browser. */
async function avgColor(page, clip) {
  const buf = await page.screenshot({ clip, type: 'png' });
  return page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const cv = document.createElement('canvas');
    cv.width = bmp.width;
    cv.height = bmp.height;
    const g = cv.getContext('2d');
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let r = 0, gg = 0, b = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    return [r / n, gg / n, b / n];
  }, buf.toString('base64'));
}
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/* ---------------------------------------------------------------------------------------------------------- */

await step('W1 /world renders the village: one canvas, hub-scene with data-fallback false, one h1, greeting by nickname, no fallback', async () => {
  const { ctx, page } = await newPage();
  await openWorld(page);
  expect((await page.getByTestId('hub-scene').getAttribute('data-fallback')) === 'false', 'expected the 3D scene, got the fallback');
  expect((await page.locator('canvas').count()) === 1, 'expected exactly one canvas');
  expect((await page.locator('h1').count()) === 1, `expected exactly one h1, got ${await page.locator('h1').count()}`);
  expect((await page.locator('h1').innerText()) === 'WonderWorld', 'h1 should read WonderWorld');
  const body = await page.locator('.world-stage').innerText();
  expect(body.includes('Hello, Starry!'), 'greeting should use the nickname');
  expect((await api(page, 'index')) === 0, 'should start at the arrival chapter');
  expect(!(await page.getByTestId('gateway-card').count()), 'the landmark card should not show at the arrival');
  await shot(page, 'W1-arrival-desktop');
  await ctx.close();
});

await step('W2 the camera reaches each of the 8 chapters, facing that chapter\'s landmark, and the sky darkens along the road', async () => {
  const { ctx, page } = await newPage(CALM);
  await openWorld(page);
  const sky = [];
  for (let k = 0; k < 8; k++) {
    await scrollToProgress(page, k / 7);
    expect((await api(page, 'index')) === k, `chapter index at ${k}/7`);
    if (k >= 1) {
      const L = (await api(page, 'landmarks'))[k - 1];
      const c = await api(page, 'camera');
      const v = { x: L.x - c.x, y: L.y + 3 - c.y, z: L.z - c.z };
      const d = Math.hypot(v.x, v.y, v.z);
      expect(d > 6 && d < 19, `chapter ${k}: camera is ${d.toFixed(1)} units from the landmark`);
      const dot = (v.x * c.dx + v.y * c.dy + v.z * c.dz) / d;
      expect(dot > 0.8, `chapter ${k}: camera should face the landmark (dot ${dot.toFixed(2)})`);
    }
    sky.push(lum(await avgColor(page, { x: 300, y: 70, width: 800, height: 120 })));
    await shot(page, `W2-chapter-${k}-desktop`);
  }
  expect(sky[0] > sky[7] + 25, `the sky should be much darker at the end (sunset ${sky[0].toFixed(0)}, night ${sky[7].toFixed(0)})`);
  expect(sky[0] > sky[4] && sky[4] > sky[7], `sky should darken from sunset through the middle to night (${sky.map((s) => s.toFixed(0)).join(', ')})`);
  await ctx.close();
});

await step('W3 seven touchable landmarks equal seven dock actions, each named "Open {module}"', async () => {
  const { ctx, page } = await newPage();
  await openWorld(page);
  const pick = (await api(page, 'pickables')).sort();
  expect(JSON.stringify(pick) === JSON.stringify([...IDS].sort()), `pickables should be the seven landmarks, got ${JSON.stringify(pick)}`);
  await page.getByTestId('dock-toggle').click();
  for (const id of IDS) {
    const t = await page.getByTestId(`dock-${id}`).innerText();
    expect(t.trim() === `Open ${NAMES[id]}`, `dock item ${id} should read "Open ${NAMES[id]}", got "${t}"`);
  }
  const items = await page.locator('[data-testid^="dock-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')).filter((t) => t !== 'dock-toggle' && t !== 'dock-panel'));
  expect(items.length === 7, `dock should offer exactly 7 actions, got ${items.length}`);
  await ctx.close();
});

await step('W4 a landmark wakes on arrival, on pointer hover and on dock focus (one at a time), and the cursor and glow reset', async () => {
  const { ctx, page } = await newPage(CALM);
  await openWorld(page);
  expect((await api(page, 'awake')) === null, 'nothing awake at the arrival');
  await scrollToProgress(page, 3 / 7);
  expect((await api(page, 'awake')) === 'dreamland', 'the chapter landmark should be awake on arrival');
  // pointer: hover another landmark if it is on screen
  const p = await api(page, 'screenOf', 'kindness');
  if (p && p.x > 40 && p.x < 1400 && p.y > 90 && p.y < 800) {
    await page.mouse.move(p.x, p.y);
    await page.waitForTimeout(250);
    expect((await api(page, 'awake')) === 'kindness', `hovering the carnival tent should wake it, awake is ${await api(page, 'awake')}`);
    expect((await page.evaluate(() => document.body.style.cursor)) === 'pointer', 'cursor should be a pointer on a landmark');
    await page.mouse.move(8, 400);
    await page.waitForTimeout(250);
    expect((await api(page, 'awake')) === 'dreamland', 'leaving should return to the chapter landmark');
    expect((await page.evaluate(() => document.body.style.cursor)) === '', 'cursor should reset');
  }
  // keyboard / dock focus
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('dock-memory').focus();
  await page.waitForTimeout(250);
  expect((await api(page, 'awake')) === 'memory', 'focusing a dock item should wake its landmark');
  await page.getByTestId('dock-toggle').focus();
  await page.waitForTimeout(250);
  expect((await api(page, 'awake')) === 'dreamland', 'moving focus away should return to the chapter landmark');
  await ctx.close();
});

for (const id of IDS) {
  const mode = id === 'families' ? '3D click' : id === 'dreamland' ? 'dock keyboard' : 'HUD button';
  await step(`W5 enter ${NAMES[id]} by ${mode} and reach ${PATHS[id]}`, async () => {
    const { ctx, page } = await newPage();
    await openWorld(page);
    await page.getByTestId(`chapter-dot-${id}`).click();
    await page.getByTestId(`open-${id}`).waitFor({ state: 'visible' });
    await page.waitForTimeout(1500);
    if (mode === 'HUD button') {
      await page.getByRole('button', { name: `Open ${NAMES[id]}` }).click();
    } else if (mode === '3D click') {
      const p = await api(page, 'screenOf', id);
      expect(p && p.x > 20 && p.x < 1420 && p.y > 80 && p.y < 800, `${id} should be on screen at its chapter, got ${JSON.stringify(p)}`);
      await page.mouse.move(p.x, p.y);
      await page.waitForTimeout(200);
      await page.mouse.click(p.x, p.y);
    } else {
      await page.getByTestId('dock-toggle').click();
      await page.getByTestId(`dock-${id}`).focus();
      await page.keyboard.press('Enter');
    }
    await page.waitForURL(new RegExp(PATHS[id] + '$'), { timeout: 6000 });
    // the module page loads lazily: wait until its own heading replaces WonderWorld's
    await page.waitForFunction((n) => (document.querySelector('h1')?.textContent || '').includes(n), NAMES[id], { timeout: 10000 }).catch(() => {});
    expect((await page.getByRole('heading', { level: 1 }).first().innerText()).includes(NAMES[id]), `${PATHS[id]} should show ${NAMES[id]}`);
    await ctx.close();
  });
}

await step('W6 the fly-through really moves the camera into the doorway, fades out, and opens the module', async () => {
  const { ctx, page } = await newPage();
  await openWorld(page);
  await page.getByTestId('chapter-dot-wonderfest').click();
  await page.getByTestId('open-wonderfest').waitFor({ state: 'visible' });
  await page.waitForTimeout(1500);
  const a = await api(page, 'camera');
  await page.getByTestId('open-wonderfest').click();
  await page.waitForTimeout(650);
  const b = await api(page, 'camera');
  expect(dist3(a, b) > 1.5, `the camera should have flown towards the doorway (moved ${dist3(a, b).toFixed(2)})`);
  expect((await page.getByTestId('enter-fade').count()) === 1, 'the fade should be showing');
  expect(await page.getByTestId('open-wonderfest').isDisabled(), 'the Open button should be disabled while entering');
  await shot(page, 'W6-mid-flight');
  await page.waitForURL(/\/wonderfest$/, { timeout: 5000 });
  await ctx.close();
});

await step('W7 calm motion: no flight (the camera stays put), a short fade, and the module opens quickly', async () => {
  const { ctx, page } = await newPage(CALM);
  await openWorld(page);
  expect(await page.evaluate(() => document.documentElement.classList.contains('calm')), 'calm class expected');
  await page.getByTestId('chapter-dot-kindness').click();
  await page.getByTestId('open-kindness').waitFor({ state: 'visible' });
  await page.waitForTimeout(1500);
  const a = await api(page, 'camera');
  const t0 = Date.now();
  await page.getByTestId('open-kindness').click();
  await page.waitForTimeout(100);
  const b = await api(page, 'camera');
  expect(dist3(a, b) < 0.05, `calm mode must not fly the camera (moved ${dist3(a, b).toFixed(2)})`);
  await page.waitForURL(/\/kindness$/, { timeout: 3000 });
  expect(Date.now() - t0 < 1600, `calm entry should be quick, took ${Date.now() - t0} ms`);
  await ctx.close();
});

await step('W8 without WebGL: the 2D alternative shows the message, a heading and all seven module links, with no dead controls', async () => {
  const { ctx, page } = await newPage();
  await page.goto(WORLD + '?nogl=1', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('hub-scene').waitFor();
  expect((await page.getByTestId('hub-scene').getAttribute('data-fallback')) === 'true', 'expected the fallback');
  expect((await page.locator('canvas').count()) === 0, 'no canvas expected');
  expect((await page.locator('h1').count()) === 1, 'one h1 expected');
  expect((await page.getByTestId('chapter-nav').count()) === 0, 'chapter controls would do nothing without 3D, so they must not show');
  expect((await page.getByTestId('dock-toggle').count()) === 0, 'the dock would do nothing without 3D, so it must not show');
  for (const id of IDS) expect(await page.locator(`ul >> a[href="${PATHS[id]}"]`).first().isVisible(), `a link to ${PATHS[id]} should be on the page`);
  expect(await page.getByTestId('hub-wondermap').isVisible(), 'the WonderMap link should be on the page');
  const h = await page.evaluate(() => ({ stage: document.querySelector('.world-stage').offsetHeight, vh: innerHeight }));
  expect(h.stage < h.vh * 0.75, `the fallback hero should be short so the cards come into view (${h.stage}px of ${h.vh})`);
  await shot(page, 'W8-nogl-desktop');
  await ctx.close();
});

await step('W9 mobile 390x844 touch: controls fit, 48 px targets, nothing overlaps the tab bar, finger scroll works, a tap enters', async () => {
  const { ctx, page } = await newPage(MOBILE);
  await openWorld(page);
  const fits = await page.evaluate(() => {
    const r = document.querySelector('[data-testid=chapter-nav]').getBoundingClientRect();
    return { l: r.left, r: r.right, w: innerWidth, sw: document.documentElement.scrollWidth };
  });
  expect(fits.l >= 0 && fits.r <= fits.w, `the chapter controls must fit the screen (${fits.l}..${fits.r} of ${fits.w})`);
  expect(fits.sw <= fits.w + 1, `no horizontal overflow (${fits.sw} > ${fits.w})`);
  // finger scroll with a real touch swipe
  const cdp = await ctx.newCDPSession(page);
  for (let drag = 0; drag < 3; drag++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 700 }] });
    for (let i = 1; i <= 14; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 700 - i * 34 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1200);
  expect((await page.evaluate(() => scrollY)) > 200, 'a finger swipe on the canvas should scroll the page');
  expect((await api(page, 'index')) >= 1, 'the swipe should have walked down the road');
  await scrollToProgress(page, 1 / 7);
  const card = await page.evaluate(() => {
    const b = (s) => document.querySelector(s)?.getBoundingClientRect();
    const tabs = [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().top > innerHeight - 90 && /Home/.test(n.textContent || ''))?.getBoundingClientRect();
    const open = b('[data-testid=open-happyhaunts]');
    const nav = b('[data-testid=chapter-nav]');
    const card = b('[data-testid=gateway-card]');
    const next = b('[data-testid=chapter-next]');
    return { open, nav, card, tabs: tabs ? { top: tabs.top } : null, next };
  });
  expect(card.open && card.open.height >= 47.5, `the Open button must be at least 48 px tall (${card.open?.height})`);
  expect(card.next && card.next.height >= 47.5 && card.next.width >= 47.5, 'the Next button must be at least 48 px');
  expect(card.card.bottom <= card.nav.top + 1, `the card must sit above the chapter controls (${card.card.bottom} vs ${card.nav.top})`);
  expect(!card.tabs || card.nav.bottom <= card.tabs.top + 1, `the chapter controls must sit above the tab bar (${card.nav.bottom} vs ${card.tabs?.top})`);
  await shot(page, 'W9-mobile-happyhaunts');
  await page.getByTestId('open-happyhaunts').tap();
  await page.waitForURL(/\/happyhaunts$/, { timeout: 6000 });
  await ctx.close();
});

const SAVED = () => {
  const ch = (id, name, species) => ({ id, name, species, color: '#ffffff', accent: '#7c4dff', costume: 'none', accessory: 'none', expression: 'happy', animation: 'wave', personality: 'x', catchphrase: 'y', createdAt: 1, updatedAt: 1 });
  localStorage.setItem('hw.v1.ex_f.characters', JSON.stringify([ch('c1', 'Boo', 'ghost'), ch('c2', 'Pip', 'pumpkin')]));
  localStorage.setItem('hw.v1.ex_f.families', JSON.stringify([{ id: 'fam-1', name: 'F', motto: '', homeStyle: 'cottage', homeColor: '#fff', homeLocation: 'x', activitiesDone: [], createdAt: 1, updatedAt: 1, members: [{ id: 'mem-1', name: 'Papa', role: 'parent', trait: 't', color: '#ff8a1f', species: 'pumpkin' }] }]));
  localStorage.setItem('hw.v1.ex_f.creations', JSON.stringify([1, 2, 3].map((n) => ({ id: 'cr' + n, kind: 'pumpkin', title: 'T' + n, data: {}, createdAt: 1 }))));
  localStorage.setItem('hw.v1.ex_f.memories', JSON.stringify([1, 2, 3, 4].map((n) => ({ id: 'm' + n, title: 'M' + n, message: 'x', kind: 'happy', mood: 'joy', color: '#fff', plant: 'sunflower', growth: 0, wateredOn: [] }))));
  localStorage.setItem('hw.v1.ex_f.progress', JSON.stringify({ kindness: [1, 2, 3, 4, 5].map((n) => ({ activityId: 'a' + n, date: '2026-11-01' })), visitedPlaces: ['pumpkin-town', 'x', 'y'] }));
};

await step('W10 plaques show what the explorer has saved (and gentle invitations when there is nothing), and entering and returning leaves the data unchanged', async () => {
  const want = { happyhaunts: '2 friends made', families: '1 family', dreamland: '3 places visited', kindness: '5 kind lanterns', studio: '3 creations', memory: '4 memories', wonderfest: 'Join the festival' };
  const { ctx, page } = await newPage(CALM, SAVED);
  await openWorld(page);
  for (let k = 1; k <= 7; k++) {
    await scrollToProgress(page, k / 7);
    const t = (await page.getByTestId('plaque-text').innerText()).trim();
    expect(t === want[IDS[k - 1]], `plaque for ${IDS[k - 1]} should read "${want[IDS[k - 1]]}", got "${t}"`);
  }
  await shot(page, 'W10-saved-data');
  const snap = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('hw.v1.')).sort(([a], [b]) => a.localeCompare(b))));
  const before = await snap();
  await page.getByTestId('chapter-dot-happyhaunts').click();
  await page.getByTestId('open-happyhaunts').waitFor({ state: 'visible' });
  await page.getByTestId('open-happyhaunts').click();
  await page.waitForURL(/\/happyhaunts$/, { timeout: 6000 });
  await page.goBack();
  await page.getByTestId('hub-scene').waitFor();
  await page.waitForTimeout(1000);
  const after = await snap();
  expect(JSON.stringify(before) === JSON.stringify(after), 'saved data must be unchanged after entering a module and coming back');
  await ctx.close();
  // an empty profile: invitations, never a shortfall
  const e = await newPage(CALM);
  await openWorld(e.page);
  const empty = {};
  for (let k = 1; k <= 6; k++) {
    await scrollToProgress(e.page, k / 7);
    empty[IDS[k - 1]] = (await e.page.getByTestId('plaque-text').innerText()).trim();
  }
  for (const [id, t] of Object.entries(empty)) expect(/^No .+ yet\. .+!$/.test(t), `empty plaque for ${id} should be a friendly invitation, got "${t}"`);
  await e.ctx.close();
});

await step('W11 keyboard only: Tab reaches the skip link, the chapter controls, the dock and the Open button; focus is visible; the live region announces; Enter opens', async () => {
  const { ctx, page } = await newPage(CALM);
  await openWorld(page);
  await page.locator('a.world-skip').waitFor({ state: 'attached' });
  const seen = [];
  for (let i = 0; i < 40 && !seen.includes('chapter-next'); i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => document.activeElement?.getAttribute('data-testid') || document.activeElement?.className || document.activeElement?.tagName));
  }
  expect(seen.some((s) => String(s).includes('world-skip')), `the skip link should be reached by Tab (saw ${seen.slice(0, 8).join(', ')})`);
  expect(seen.includes('dock-toggle'), 'the Controls button should be reached by Tab');
  expect(seen.includes('chapter-next'), 'the chapter Next button should be reached by Tab');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  expect((await api(page, 'index')) === 1, 'Enter on Next should go to the first landmark');
  expect((await page.getByTestId('chapter-live').innerText()).trim() === 'HappyHaunts', 'the live region should announce the chapter');
  await page.getByTestId('open-happyhaunts').focus();
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement);
    return { outline: parseFloat(s.outlineWidth), shadow: s.boxShadow };
  });
  expect(ring.outline > 0 || (ring.shadow && ring.shadow !== 'none'), `the Open button must show a focus ring (${JSON.stringify(ring)})`);
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/happyhaunts$/, { timeout: 4000 });
  await ctx.close();
});

await step('W12 text on the landmark card meets 4.5:1 even over a white sky, and nothing flashes (brightness steady over 4 seconds)', async () => {
  const { ctx, page } = await newPage();
  await openWorld(page);
  await page.getByTestId('chapter-dot-kindness').click();
  await page.getByTestId('gateway-card').waitFor();
  await page.waitForTimeout(1500);
  const res = await page.evaluate(() => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const card = document.querySelector('[data-testid=gateway-card]');
    const [r, g, b, a = 1] = parse(getComputedStyle(card).backgroundColor);
    const bg = [r, g, b].map((c) => c * a + 255 * (1 - a));
    const Lbg = L(...bg);
    const ratio = (rgb) => { const Lt = L(...rgb); const [hi, lo] = Lt > Lbg ? [Lt, Lbg] : [Lbg, Lt]; return (hi + 0.05) / (lo + 0.05); };
    const white = parse(getComputedStyle(card.querySelector('h2')).color).slice(0, 3);
    const plaque = parse(getComputedStyle(card.querySelector('[data-testid=plaque-text]')).color).slice(0, 3);
    const btn = document.querySelector('[data-testid=open-kindness]');
    const btnBg = parse(getComputedStyle(btn).backgroundImage.match(/rgb[^)]+\)/)?.[0] ?? 'rgb(255,138,31)').slice(0, 3);
    const btnFg = parse(getComputedStyle(btn).color).slice(0, 3);
    const Lb = L(...btnBg);
    const Lf = L(...btnFg);
    return { heading: ratio(white), plaque: ratio(plaque), button: (Math.max(Lb, Lf) + 0.05) / (Math.min(Lb, Lf) + 0.05) };
  });
  expect(res.heading >= 4.5, `heading contrast ${res.heading.toFixed(2)}`);
  expect(res.plaque >= 4.5, `plaque line contrast ${res.plaque.toFixed(2)}`);
  expect(res.button >= 4.5, `button contrast ${res.button.toFixed(2)}`);
  // no flashing: sample the 3D area while the scene idles
  const samples = [];
  for (let i = 0; i < 16; i++) {
    samples.push(lum(await avgColor(page, { x: 380, y: 120, width: 700, height: 420 })));
    await page.waitForTimeout(250);
  }
  const swing = Math.max(...samples) - Math.min(...samples);
  expect(swing < 14, `the scene must not flash (brightness varied by ${swing.toFixed(1)} of 255)`);
  await ctx.close();
});

await browser.close();
const failed = results.filter((r) => !r.ok);
const lines = results.map((r) => `${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '\n      ' + r.error}`);
lines.push('', `steps: ${results.length}  passed: ${results.length - failed.length}  failed: ${failed.length}`, `console/page errors: ${issues.length}`, `external requests: ${external.size}`);
issues.slice(0, 10).forEach((i) => lines.push('  ' + i));
[...external].slice(0, 10).forEach((u) => lines.push('  EXT ' + u));
writeFileSync('.logs/e2e-wonderworld.txt', lines.join('\n'));
writeFileSync('.logs/e2e-wonderworld.json', JSON.stringify({ results, issues, external: [...external] }, null, 1));
console.log(lines.join('\n'));
process.exit(failed.length || issues.length || external.size ? 1 : 0);
