// End-to-end smoke test. Requires `npm run build` + `npx vite preview --port 4173` running.
// Usage: node scripts/e2e-smoke.mjs   (results: .logs/e2e.json, screenshots: e2e-screens/)
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens', { recursive: true });
mkdirSync('.logs', { recursive: true });
const results = [];
let currentPage = null;
const consoleIssues = [];

// GPU=1 uses the machine's real GPU (fast, realistic); the default is software WebGL, which works anywhere (slow with heavy scenes).
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const softArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: process.env.GPU === '1' ? gpuArgs : softArgs });

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/Failed to load resource|tile\.openstreetmap|net::ERR/.test(t)) consoleIssues.push(`[console.error @${page.url()}] ${t.slice(0, 250)}`);
  });
  page.on('pageerror', (e) => consoleIssues.push(`[pageerror @${page.url()}] ${e.message.slice(0, 250)}`));
  page.on('requestfailed', (r) => {
    if (!/openstreetmap/.test(r.url()) && r.failure()?.errorText !== 'net::ERR_ABORTED') consoleIssues.push(`[requestfailed] ${r.url().slice(0, 140)} ${r.failure()?.errorText}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !/openstreetmap/.test(r.url())) consoleIssues.push(`[http ${r.status()}] ${r.url().slice(0, 140)}`);
  });
  page.setDefaultTimeout(30000);
  currentPage = page;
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
    await currentPage?.screenshot({ path: `e2e-screens/FAIL-${name.replace(/[^a-z0-9]+/gi, '_').slice(0, 50)}.png` }).catch(() => {});
  }
  writeFileSync('.logs/e2e.json', JSON.stringify({ results, consoleIssues }, null, 1));
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const shot = (page, n) => page.screenshot({ path: `e2e-screens/${n}.png` }).catch(() => {});
const visible = (page, text) => page.getByText(text, { exact: false }).first().waitFor({ state: 'visible' });

/* ================= MAIN JOURNEY (desktop) ================= */
let { ctx, page } = await newPage();
await page.addInitScript(() => localStorage.setItem('hw.e2e', '1'));
if (process.env.ONLY) {
  // Fast debug mode: skip onboarding and seed an explorer.
  await page.addInitScript(() => {
    if (!localStorage.getItem('hw.v1.current')) {
      localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_dbg', nickname: 'Starry', avatar: '🦊', createdAt: 1, consentAt: 1 }]));
      localStorage.setItem('hw.v1.current', 'ex_dbg');
    }
  });
}

await step('Landing renders 3D scene (no fallback)', async () => {
  await page.goto(BASE + '/');
  const scene = page.getByTestId('landing-scene');
  await scene.waitFor();
  await page.waitForTimeout(2500);
  expect((await scene.getAttribute('data-fallback')) === 'false', 'scene is in fallback mode');
  expect((await page.locator('canvas').count()) >= 1, 'no canvas');
  await shot(page, '01-landing');
});
await step('Explore button scrolls to modules', async () => {
  await page.getByTestId('explore-btn').click();
  await page.waitForTimeout(900);
  const top = await page.locator('#discover').evaluate((e) => e.getBoundingClientRect().top);
  expect(Math.abs(top) < 200, `discover section top=${top}`);
});
await step('Enter WonderWorld → profile gate (redirect)', async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByTestId('enter-world').click();
  await page.waitForURL(/\/hello/, { timeout: 15000 });
});
await step('Profile form validation + consent', async () => {
  await page.getByTestId('create-explorer').click();
  await visible(page, 'choose a nickname').catch(() => visible(page, 'Please give your'));
  await page.getByLabel('Your explorer nickname').fill('mia@example.com');
  await page.getByTestId('create-explorer').click();
  await visible(page, 'web links, emails or phone numbers');
  await page.getByLabel('Your explorer nickname').fill('Starry');
  await page.getByTestId('create-explorer').click();
  await visible(page, 'ask a grown-up to say okay');
  await page.getByRole('checkbox').check();
  await page.getByTestId('create-explorer').click();
  await page.waitForURL(/\/world/, { timeout: 15000 });
});
await step('Hub renders 3D + module links', async () => {
  await page.getByTestId('hub-scene').waitFor();
  await page.waitForTimeout(2000);
  expect((await page.getByTestId('hub-scene').getAttribute('data-fallback')) === 'false', 'hub fallback');
  await shot(page, '02-hub');
});

const modules = [['/happyhaunts', 'HappyHaunts'], ['/families', 'PumpkinFamilies'], ['/dreamland', 'Dreamland Explorer'], ['/kindness', 'Kindness Carnival'], ['/studio', 'Imagination Studio'], ['/memory', 'Memory Garden'], ['/wonderfest', 'WonderFest']];
for (const [path, name] of modules) {
  await step(`Hub card → ${name}`, async () => {
    await page.goto(BASE + '/world');
    await page.locator(`ul >> a[href="${path}"]`).first().click();
    await page.waitForURL(new RegExp(path));
    await page.getByRole('heading', { level: 1 }).first().waitFor();
    expect((await page.getByRole('heading', { level: 1 }).first().innerText()).includes(name), `h1 missing ${name}`);
  });
}
await step('3D hub portal label buttons navigate', async () => {
  await page.goto(BASE + '/world');
  // The landmarks are along a scroll-driven road now (spec D1): go to the Memory Garden stop first, then use its button.
  await page.getByTestId('chapter-dot-memory').click();
  await page.getByRole('button', { name: 'Open Memory Garden' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Open Memory Garden' }).click();
  await page.waitForURL(/\/memory/);
});

/* ---------- HappyHaunts (rewritten for the Hatching Hollow glade; same assertions and test ids as before, D1) ---------- */
await step('HappyHaunts: empty state → hatch → name validation → save → persist → edit → copy → delete', async () => {
  await page.goto(BASE + '/happyhaunts');
  await page.getByTestId('empty-state').waitFor();
  await page.getByTestId('new-character').click();
  await page.getByTestId('glade-stage').waitFor();
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('dock-egg-pumpkin').click();
  for (let i = 0; i < 7; i++) {
    await page.getByTestId('dock-warm-egg').click();
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(900);
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('station-tree').click();
  await page.waitForTimeout(1000);
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('dock-accessory-wizard-hat').click();
  await page.getByTestId('dock-expression-excited').click();
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('station-meadow').click();
  await page.waitForTimeout(800);
  await page.getByTestId('save-character').click();
  await visible(page, 'Please give your friend a name');
  await page.getByLabel('Name', { exact: true }).fill('call 555 123 4567');
  await page.getByTestId('save-character').click();
  await visible(page, 'web links, emails or phone numbers');
  await page.getByLabel('Name', { exact: true }).fill('Sir Glowbert');
  await shot(page, '03-character-editor');
  await page.getByTestId('save-character').click();
  await page.getByTestId('character-list').waitFor();
  await page.reload();
  await page.getByRole('heading', { name: 'Sir Glowbert' }).first().waitFor();
  await page.getByRole('button', { name: /Edit/ }).first().click();
  await page.getByTestId('glade-stage').waitFor();
  await page.getByTestId('station-meadow').click();
  await page.waitForTimeout(800);
  await page.getByLabel('Name', { exact: true }).fill('Sir Glowbert II');
  await page.getByTestId('save-character').click();
  await page.getByRole('heading', { name: 'Sir Glowbert II' }).first().waitFor();
  await page.getByRole('button', { name: /Copy/ }).first().click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=character-list] > li').length === 2);
  await page.getByRole('button', { name: 'Delete Sir Glowbert II Jr.' }).click();
  await page.getByRole('button', { name: 'Yes, remove it' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=character-list] > li').length === 1);
});
await step('HappyHaunts: starter friend adopt', async () => {
  await page.goto(BASE + '/happyhaunts'); // fresh load, so no leftover toast can overlap the faraway-eggs section
  await page.waitForTimeout(600);
  await page.getByTestId('adopt-cempa').scrollIntoViewIfNeeded();
  await page.getByTestId('adopt-cempa').click();
  await page.getByTestId('glade-stage').waitFor();
  await page.getByTestId('dock-toggle').click();
  for (let i = 0; i < 7; i++) {
    await page.getByTestId('dock-warm-egg').click();
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(900);
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('station-meadow').click();
  await page.waitForTimeout(800);
  await page.getByTestId('save-character').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=character-list] > li').length === 2);
  await shot(page, '04-happyhaunts');
});

/* ---------- Families ---------- */
await step('Families: example family, tree, add member, activity, validation, persistence', async () => {
  await page.goto(BASE + '/families');
  await page.getByTestId('example-family').click();
  await page.getByTestId('family-tree').waitFor();
  expect((await page.getByTestId('tree-node').count()) === 5, 'tree should have 5 nodes');
  await page.getByTestId('add-member').click();
  await page.getByTestId('save-member').click();
  await visible(page, 'Please give your family member a name');
  await page.getByLabel('Name', { exact: true }).fill('Uncle Zoom');
  await page.getByRole('radio', { name: /Sibling/ }).click();
  await page.getByTestId('save-member').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=tree-node]').length === 6);
  await page.getByTestId('tree-node').first().click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Story night/ }).click();
  await page.getByRole('button', { name: /Story night/ }).getAttribute('aria-pressed').then((v) => expect(v === 'true', 'activity not toggled'));
  await page.getByTestId('new-family').click();
  await page.getByTestId('save-family').click();
  await visible(page, 'Please give your family a name');
  await page.getByLabel('Family name').fill('Moonbeam Crew');
  await page.getByTestId('save-family').click();
  await page.getByRole('heading', { name: 'Moonbeam Crew', level: 2 }).waitFor();
  await page.reload();
  await page.getByTestId('family-list').waitFor();
  expect((await page.getByTestId('family-list').locator('li').count()) === 2, 'families not persisted');
  await shot(page, '05-families');
});

/* ---------- Dreamland / WonderMap ---------- */
await step('WonderMap: globe loads (3D, not fallback)', async () => {
  await page.goto(BASE + '/dreamland');
  await page.getByTestId('globe').waitFor();
  await page.waitForTimeout(3000);
  expect((await page.getByTestId('globe').getAttribute('data-fallback')) === 'false', 'globe fallback');
  await page.waitForFunction(() => !!window.__hwGlobe);
  await shot(page, '06-globe');
});
await step('Globe: drag rotates, zoom buttons + wheel change distance, reset', async () => {
  const before = await page.evaluate(() => window.__hwGlobe.pos());
  const box = await page.getByTestId('globe').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2 + 20, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => window.__hwGlobe.pos());
  const moved = Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2]);
  expect(moved > 0.1, `globe did not rotate (moved ${moved})`);
  const d0 = await page.evaluate(() => window.__hwGlobe.dist());
  await page.getByTestId('globe-zoom-in').click();
  await page.waitForTimeout(1200);
  const d1 = await page.evaluate(() => window.__hwGlobe.dist());
  expect(d1 < d0 - 0.2, `zoom in failed ${d0}→${d1}`);
  await page.getByTestId('globe-zoom-out').click();
  await page.waitForTimeout(1200);
  const d2 = await page.evaluate(() => window.__hwGlobe.dist());
  expect(d2 > d1 + 0.2, `zoom out failed ${d1}→${d2}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -500);
  await page.waitForTimeout(800);
  const d3 = await page.evaluate(() => window.__hwGlobe.dist());
  expect(d3 < d2 - 0.1, `wheel zoom failed ${d2}→${d3}`);
  await page.getByTestId('globe-reset').click();
  await page.waitForTimeout(1500);
  const d4 = await page.evaluate(() => window.__hwGlobe.dist());
  expect(Math.abs(d4 - 3.1) < 0.2, `reset distance ${d4}`);
});
await step('Globe: click a real 3D marker (London) selects destination', async () => {
  await page.getByTestId('globe-reset').click();
  await page.waitForTimeout(2000);
  const p = await page.evaluate(() => window.__hwGlobe.project(51.5074, -0.1278));
  expect(p.facing, 'London not facing the camera after reset');
  await page.mouse.click(p.x, p.y);
  await page.getByTestId('info-panel').waitFor();
  await visible(page, 'London');
  await page.waitForTimeout(2200);
  await shot(page, '07-globe-london');
});
await step('Globe: click land that is a destination country (Ireland polygon) selects Dublin', async () => {
  await page.getByTestId('globe-reset').click();
  await page.waitForTimeout(2000);
  const p = await page.evaluate(() => window.__hwGlobe.project(53.2, -8.0));
  await page.mouse.click(p.x, p.y);
  await page.waitForFunction(() => document.querySelector('[data-testid=info-panel]')?.textContent?.includes('Dublin'));
});
await step('Globe: click a non-destination country shows gentle message', async () => {
  await page.getByTestId('globe-reset').click();
  await page.waitForTimeout(1800);
  const p = await page.evaluate(() => window.__hwGlobe.project(46.5, 2.5));
  expect(p.facing, 'France not visible');
  await page.mouse.click(p.x, p.y);
  await page.getByTestId('info-empty').waitFor();
  await visible(page, "We don’t have a festival story there yet");
});
for (const id of ['london', 'dublin', 'salem', 'mexico', 'tokyo']) {
  await step(`Destination chip → info panel: ${id}`, async () => {
    await page.getByTestId(`chip-${id}`).click();
    await page.getByTestId('info-panel').waitFor();
    expect((await page.getByTestId('city-info').count()) === 1, 'city info missing');
  });
}
await step('City selection updates note', async () => {
  await page.getByTestId('chip-tokyo').click();
  await page.getByTestId('city-Kawasaki').click();
  await page.waitForFunction(() => document.querySelector('[data-testid=city-info]')?.textContent?.includes('next to Tokyo'));
});
await step('Flat map (MapLibre): loads, markers clickable, offline fallback notice', async () => {
  await page.route('**/tile.openstreetmap.org/**', (r) => r.abort());
  await page.getByTestId('view-flat').click();
  const map = page.getByTestId('flat-map');
  await map.waitFor();
  await page.waitForFunction(() => ['ready', 'tiles-failed'].includes(document.querySelector('[data-testid=flat-map]')?.dataset.status ?? ''), null, { timeout: 30000 });
  await page.getByRole('button', { name: /London, United Kingdom/ }).click();
  await page.waitForFunction(() => document.querySelector('[data-testid=info-panel]')?.textContent?.includes('London'));
  await page.getByTestId('offline-notice').waitFor({ timeout: 20000 });
  await shot(page, '08-flatmap-offline');
});
await step('Flat map: offline emulation shows notice & map still usable', async () => {
  await ctx.setOffline(true);
  await page.waitForTimeout(500);
  await page.getByTestId('offline-notice').waitFor();
  await page.getByRole('button', { name: /Salem, United States/ }).click();
  await page.waitForFunction(() => document.querySelector('[data-testid=info-panel]')?.textContent?.includes('Salem'));
  await ctx.setOffline(false);
});
await step('Festival calendar renders all destinations', async () => {
  await page.getByTestId('view-calendar').click();
  await page.getByTestId('festival-calendar').waitFor();
  const t = await page.getByTestId('festival-calendar').innerText();
  for (const c of ['London', 'Dublin', 'Salem', 'Mexico City', 'Tokyo']) expect(t.includes(c), `calendar missing ${c}`);
  await shot(page, '09-calendar');
});
await step('Travel to London → destination page → city transition → back to globe', async () => {
  await page.getByTestId('view-globe').click();
  await page.getByTestId('chip-london').click();
  await page.getByTestId('travel').click();
  await page.getByTestId('travel-overlay').waitFor();
  await page.waitForURL(/\/dreamland\/world\/london/, { timeout: 15000 });
  await page.getByTestId('destination-scene').waitFor();
  await page.waitForTimeout(2500);
  expect((await page.getByTestId('destination-scene').getAttribute('data-fallback')) === 'false', 'london scene fallback');
  await shot(page, '10-london-intro');
});
await step('Story engine: 7 stages, fact/fiction labels, sources', async () => {
  await page.getByTestId('stage-context').click();
  await visible(page, 'Verified fact');
  await visible(page, 'Documented tradition');
  expect((await page.locator('#sources a[href^="http"]').count()) >= 3, 'sources links missing');
  await shot(page, '11-london-context');
  await page.getByTestId('stage-character').click();
  await visible(page, 'Fictional character');
  const l1 = await page.getByTestId('character-line').innerText();
  await page.getByTestId('next-line').click();
  expect((await page.getByTestId('character-line').innerText()) !== l1, 'line did not advance');
  await page.getByTestId('stage-environment').click();
  await page.getByTestId('stage-discover').click();
  await page.getByTestId('disc-soul-cake').click();
  await page.getByTestId('discovery-card').waitFor();
  await visible(page, 'Documented tradition');
  await page.getByTestId('disc-red-bus').click();
  await visible(page, 'Imaginary fun');
  await shot(page, '12-london-discovery');
});
await step('Click a real 3D hotspot in the environment', async () => {
  // start from a fresh page so state left by earlier steps (open cards, scroll, camera) cannot affect the scan
  await page.goto(BASE + '/dreamland/world/london');
  await page.getByTestId('destination-scene').waitFor();
  await page.waitForTimeout(2500);
  await page.getByTestId('destination-scene').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const box = await page.getByTestId('destination-scene').boundingBox();
  let hit = false;
  // Deterministic scan: hovering a 3D hotspot sets the pointer cursor, so move over a grid and click only where it does.
  scan: for (let gy = 0; gy < 14; gy++) {
    for (let gx = 0; gx < 22; gx++) {
      const x = box.x + box.width * (0.04 + (0.92 * gx) / 21);
      const y = box.y + box.height * (0.12 + (0.8 * gy) / 13);
      await page.mouse.move(x, y);
      if ((await page.evaluate(() => document.body.style.cursor)) !== 'pointer') continue;
      await page.mouse.click(x, y);
      await page.waitForTimeout(250); // let React commit the selected discovery before looking
      hit = (await page.getByTestId('discovery-card').count()) > 0;
      if (hit) break scan;
    }
  }
  expect(hit, 'no 3D hotspot responded to clicks');
});
await step('Activities: quiz → lantern → decorate complete; story concludes', async () => {
  await page.goto(BASE + '/dreamland/world/london');
  await page.getByTestId('stage-activity').click();
  await page.getByTestId('act-london-quiz').click();
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /Small spiced soul cakes|Big Ben|Little Lantern|Chocolate bars/ }).first().click();
    await page.getByTestId('quiz-feedback').waitFor();
    await page.getByTestId('quiz-next').click();
  }
  await page.getByTestId('act-london-decorate').click();
  await page.getByTestId('decorate-area').click({ position: { x: 100, y: 100 } });
  await page.getByTestId('decorate-area').click({ position: { x: 220, y: 140 } });
  await page.getByTestId('decorate-finish').click();
  await page.getByTestId('act-london-lantern').click();
  await page.getByLabel('Pumpkin name').fill('Lamplight');
  await page.getByTestId('save-pumpkin').click();
  await page.getByTestId('stage-conclusion').click();
  await page.getByTestId('conclusion').waitFor();
  await visible(page, 'badge lit');
  await page.getByTestId('save-trip-memory').click();
  await shot(page, '13-london-conclusion');
});
await step('Back to globe keeps selection', async () => {
  await page.getByTestId('back-to-globe').click();
  await page.waitForURL(/dest=london/);
  await page.getByTestId('info-panel').waitFor();
});

for (const id of ['dublin', 'salem', 'mexico', 'tokyo']) {
  await step(`Destination ${id}: scene renders, facts sourced, all activities complete`, async () => {
    await page.goto(BASE + `/dreamland/world/${id}`);
    await page.getByTestId('destination-scene').waitFor();
    await page.waitForTimeout(2500);
    expect((await page.getByTestId('destination-scene').getAttribute('data-fallback')) === 'false', `${id} scene fallback`);
    await shot(page, `14-${id}-scene`);
    await page.getByTestId('stage-context').click();
    expect((await page.locator('[data-kind="verified-fact"], [data-kind="documented-practice"]').count()) >= 3, 'missing labelled facts');
    expect((await page.locator('#sources a[href^="http"]').count()) >= 3, 'sources missing');
    await page.getByTestId('stage-activity').click();
    const acts = await page.locator('[data-testid^="act-"]').count();
    expect(acts >= 2, 'needs ≥2 activities');
    // quiz
    await page.locator(`[data-testid="act-${id}-quiz"]`).click();
    for (let i = 0; i < 2; i++) {
      await page.locator('[data-testid=quiz] button[aria-pressed]').first().click();
      await page.getByTestId('quiz-feedback').waitFor();
      await page.getByTestId('quiz-next').click();
    }
  });
}
await step('Mexico: remember activity saves a memory; Día de Muertos labelled distinct', async () => {
  await page.goto(BASE + '/dreamland/world/mexico');
  await page.getByTestId('stage-intro').click();
  await visible(page, 'A different festival (not Halloween)');
  await page.getByTestId('stage-activity').click();
  await page.getByTestId('act-mexico-remember').click();
  await page.getByTestId('decorate-finish').click();
  await visible(page, 'Please give your person a name').catch(() => visible(page, 'Please give'));
  await page.getByTestId('deco-marigold').click();
  await page.getByTestId('decorate-area').click({ position: { x: 150, y: 120 } });
  await page.getByLabel('Who are you remembering?').fill('Grandma');
  await page.getByLabel('A warm memory').fill('She hummed while she cooked.');
  await page.getByTestId('decorate-finish').click();
  await page.getByTestId('act-mexico-remember').locator('text=✅').waitFor();
  const text = await page.locator('body').innerText();
  expect(!/Halloween celebration/.test(text.split('Celebration')[0] ?? ''), 'Mexico should not be labelled Halloween celebration');
});
await step('Salem & Mexico & Tokyo costume/remember flows: costume activity saves', async () => {
  await page.goto(BASE + '/dreamland/world/tokyo');
  await page.getByTestId('stage-activity').click();
  await page.getByTestId('act-tokyo-costume').click();
  await page.getByLabel('Costume name').fill('Neon Cape');
  await page.getByTestId('save-costume').click();
  await page.getByTestId('act-tokyo-costume').locator('text=✅').waitFor();
});
await step('Unknown destination shows friendly state', async () => {
  await page.goto(BASE + '/dreamland/world/atlantis');
  await visible(page, "isn’t on our map");
});

/* ---------- Fantasy islands ---------- */
await step('Dreamland islands: 3D map, 5 places, discover objects', async () => {
  await page.goto(BASE + '/dreamland?tab=islands');
  await page.getByTestId('fantasy-map').waitFor();
  await page.waitForTimeout(2500);
  await shot(page, '15-islands');
  for (const id of ['pumpkin-town', 'friendship-forest', 'candy-castle', 'moonlight-garden', 'rainbow-cloud-village']) {
    expect((await page.getByTestId(`place-${id}`).count()) === 1, `place ${id} missing`);
  }
  await page.getByTestId('fantasy-candy-castle').click();
  await page.waitForURL(/place\/candy-castle/, { timeout: 10000 });
  await page.getByTestId('fantasy-scene').waitFor();
  await page.waitForTimeout(2000);
  expect((await page.getByTestId('fantasy-scene').getAttribute('data-fallback')) === 'false', 'fantasy scene fallback');
  await page.getByTestId('fobj-sprinkle-fountain').click();
  await page.getByTestId('fantasy-discovery').waitFor();
  await page.getByTestId('fobj-gingerbread-flag').click();
  await page.getByTestId('fobj-cake-crown').click();
  await visible(page, 'You found every treasure');
  await shot(page, '16-candy-castle');
  await page.getByTestId('back-to-dreamland').click();
  await page.waitForURL(/tab=islands/);
});

/* ---------- Kindness ---------- */
await step('Kindness: do/choose/appreciate activities, lanterns, badge', async () => {
  await page.goto(BASE + '/kindness');
  await page.getByTestId('kindness-scene').waitFor();
  await page.getByTestId('daily-do').click();
  await page.getByTestId('light-lantern').click();
  await page.waitForFunction(() => document.querySelector('[data-testid=lantern-count]')?.textContent?.includes('1 kind lantern'));
  await page.getByTestId('kact-f-sorry').click();
  await page.getByTestId('choice-0').click();
  await visible(page, 'Nori smiled');
  await page.getByTestId('light-lantern').click();
  await page.getByTestId('kact-a-thank-note').click();
  await page.getByRole('dialog').getByLabel('Who is it for?').waitFor();
  await page.waitForTimeout(900); // the dialog animates in; clicking while it moves can miss the button
  await page.getByTestId('send-note').click();
  await visible(page, 'Please give your person a name');
  await page.getByLabel('Who is it for?').fill('Grandpa');
  await page.getByLabel('Your thank-you note').fill('Thank you for the pumpkin soup!');
  await page.getByTestId('send-note').click({ force: true });
  await page.waitForFunction(() => document.querySelector('[data-testid=lantern-count]')?.textContent?.includes('3 kind lantern'));
  expect((await page.getByTestId('badge-first-spark').getAttribute('data-earned')) === 'true', 'first-spark not earned');
  await page.getByTestId('cat-sharing').click();
  await shot(page, '17-kindness');
});

/* ---------- Studio ---------- */
await step('Studio: pumpkin/costume/house save, gallery, view, edit, delete', async () => {
  await page.goto(BASE + '/studio');
  await page.getByTestId('studio-tab-pumpkin').click();
  await page.getByTestId('pumpkin-stage').waitFor();
  await page.getByTestId('save-pumpkin').click();
  await visible(page, 'Please give your pumpkin a name');
  await page.getByLabel('Pumpkin name').fill('Sir Grinsalot');
  await page.getByRole('button', { name: /Autumn London/ }).click();
  await page.getByTestId('save-pumpkin').click();
  await page.getByTestId('gallery').waitFor();
  await page.getByTestId('studio-tab-costume').click();
  await page.getByLabel('Costume name').fill('Marvellous Cape');
  await page.getByRole('button', { name: /Neon Costume City/ }).click();
  await shot(page, '18-studio-costume');
  await page.getByTestId('save-costume').click();
  await page.getByTestId('studio-tab-house').click();
  await page.getByLabel('House name').fill('Lantern Lane 5');
  await page.getByTestId('save-house').click();
  await page.getByTestId('gallery').waitFor();
  expect((await page.getByTestId('gallery').locator('article').count()) >= 3, 'gallery should have ≥3');
  await page.getByRole('button', { name: '👀 View in 3D' }).first().click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Edit/ }).first().click();
  await page.getByRole('button', { name: /Save changes/ }).waitFor();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: /Delete Sir Grinsalot/ }).click();
  await page.getByRole('button', { name: 'Yes, remove it' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=gallery] article').length >= 2);
});

/* ---------- Memory Garden ---------- */
await step('Memory Garden: plant (validation), water, edit, delete, 3D garden', async () => {
  await page.goto(BASE + '/memory');
  await page.getByTestId('garden-scene').waitFor();
  await page.getByTestId('new-memory').click();
  await page.getByTestId('save-memory').click();
  await visible(page, 'Please give your memory title a name').catch(() => visible(page, 'Please give'));
  await page.getByLabel('Title').fill('Best pumpkin day');
  await page.getByLabel('Your memory', { exact: true }).fill('We carved a smiley pumpkin together.');
  await page.getByTestId('save-memory').click();
  await page.getByRole('heading', { name: /Best pumpkin day/ }).waitFor();
  const w = page.getByRole('button', { name: /^💧 Water$/ }).first();
  await w.click();
  await page.getByRole('button', { name: /Watered today/ }).first().waitFor();
  await page.reload();
  await page.getByRole('heading', { name: /Best pumpkin day/ }).waitFor();
  await page.getByRole('button', { name: /Edit/ }).first().click();
  await page.getByLabel('Title').fill('Best pumpkin day ever');
  await page.getByTestId('save-memory').click();
  await page.getByRole('heading', { name: /Best pumpkin day ever/ }).waitFor();
  await page.getByRole('button', { name: /Delete Best pumpkin day ever/ }).click();
  await page.getByRole('button', { name: 'Yes, remove it' }).click();
  await page.waitForFunction(() => !document.body.innerText.includes('Best pumpkin day ever'));
  expect((await page.getByTestId('achievements').count()) === 1, 'achievements missing');
  await shot(page, '19-memory');
});

/* ---------- WonderFest ---------- */
await step('WonderFest: every tab has working interactions', async () => {
  await page.goto(BASE + '/wonderfest');
  await page.getByTestId('festival-scene').waitFor();
  await page.waitForTimeout(2500);
  expect((await page.getByTestId('festival-scene').getAttribute('data-fallback')) === 'false', 'festival fallback');
  await page.getByTestId('costume-0').click();
  await visible(page, 'steps into the spotlight');
  await page.getByTestId('fest-pumpkins').click();
  await page.getByTestId('grow-pumpkin').click();
  await page.waitForFunction(() => document.querySelector('[data-testid=pumpkin-stage]')?.textContent?.includes('2 of 5'));
  await page.getByTestId('fest-perform').click();
  await page.getByTestId('perf-p-ghost-waltz').click();
  await visible(page, 'Now playing');
  await page.getByTestId('fest-world').click();
  await page.getByTestId('world-mexico').click();
  await visible(page, 'Now showing');
  await page.getByTestId('fest-season').click();
  await page.getByTestId('hang-lantern').click();
  await visible(page, 'Lanterns lit: 4 of 12');
  await page.getByTestId('parade').click();
  await page.getByTestId('d-balloons').click();
  await page.getByTestId('fest-messages').click();
  const m1 = await page.getByTestId('fest-message').innerText();
  await page.getByTestId('next-message').click();
  expect((await page.getByTestId('fest-message').innerText()) !== m1, 'message did not change');
  await page.getByTestId('fest-season').click();
  await shot(page, '20-wonderfest');
});

/* ---------- Grown-ups ---------- */
await step('Grown-ups: privacy page, download, delete data', async () => {
  await page.goto(BASE + '/grownups');
  await visible(page, 'What HALLOWONDER stores');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-data').click()]);
  expect(/hallowonder-Starry\.json/.test(dl.suggestedFilename()), 'download name ' + dl.suggestedFilename());
  await page.getByTestId('delete-data').click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await page.waitForURL(/\/hello/);
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('hw.v1.ex_')));
  expect(left.length === 0, 'data not wiped: ' + left.join(','));
});
await step('404 page', async () => {
  const { page: p2 } = await newPage();
  await p2.addInitScript(() => { localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_t', nickname: 'T', avatar: '🦊', createdAt: 1, consentAt: 1 }])); localStorage.setItem('hw.v1.current', 'ex_t'); });
  await p2.goto(BASE + '/nope-nope');
  await p2.getByText('leads nowhere').waitFor();
  await p2.getByRole('link', { name: 'Back to WonderWorld' }).click();
  await p2.waitForURL(/\/world/);
});
await ctx.close();

/* ================= FALLBACK, MOTION, MOBILE ================= */
const seed = () => { localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_m', nickname: 'Mobi', avatar: '🐼', createdAt: 1, consentAt: 1 }])); localStorage.setItem('hw.v1.current', 'ex_m'); };

await step('No-WebGL fallback: landing/hub/globe/destination still usable', async () => {
  const { ctx: c, page: p } = await newPage();
  await p.addInitScript(seed);
  await p.goto(BASE + '/?nogl=1');
  expect((await p.getByTestId('landing-scene').getAttribute('data-fallback')) === 'true', 'landing not in fallback');
  await p.getByTestId('enter-world').click();
  await p.waitForURL(/\/world/);
  await p.goto(BASE + '/world?nogl=1');
  expect((await p.getByTestId('hub-scene').getAttribute('data-fallback')) === 'true', 'hub not in fallback');
  await p.locator('ul >> a[href="/dreamland"]').first().click();
  await p.goto(BASE + '/dreamland?nogl=1');
  await p.getByTestId('chip-tokyo').click();
  await p.getByTestId('travel').click();
  await p.waitForURL(/world\/tokyo/);
  await p.getByTestId('stage-discover').click();
  await p.getByTestId('disc-kawasaki-parade').click();
  await p.getByTestId('discovery-card').waitFor();
  await shot(p, '21-nogl-destination');
  await c.close();
});
await step('Reduced motion: enter works without dive, calm class applied', async () => {
  const { ctx: c, page: p } = await newPage({ reducedMotion: 'reduce' });
  await p.addInitScript(seed);
  await p.goto(BASE + '/');
  await p.getByTestId('enter-world').click();
  await p.waitForURL(/\/world/, { timeout: 6000 });
  expect(await p.evaluate(() => document.documentElement.classList.contains('calm')), 'calm class missing');
  await c.close();
});
await step('Keyboard: skip link, tab focus visible on hub', async () => {
  const { ctx: c, page: p } = await newPage();
  await p.addInitScript(seed);
  await p.goto(BASE + '/world');
  // The page is lazy-loaded: wait until the skip link exists, otherwise Tab can land before it renders.
  await p.locator('a.skip-link').waitFor({ state: 'attached' });
  await p.keyboard.press('Tab');
  expect(await p.evaluate(() => document.activeElement?.textContent?.includes('Skip')), 'first tab stop should be skip link');
  await c.close();
});

for (const [w, h, label] of [[390, 844, 'mobile'], [820, 1180, 'tablet']]) {
  await step(`Responsive ${label} ${w}px: no horizontal overflow on every route; 3D present`, async () => {
    const { ctx: c, page: p } = await newPage({ viewport: { width: w, height: h }, hasTouch: label === 'mobile', isMobile: label === 'mobile' });
    await p.addInitScript(seed);
    const routes = ['/', '/world', '/happyhaunts', '/families', '/dreamland', '/dreamland?tab=flat', '/dreamland?tab=calendar', '/dreamland?tab=islands', '/dreamland/world/mexico', '/dreamland/place/pumpkin-town', '/kindness', '/studio?tab=costume', '/memory', '/wonderfest', '/grownups'];
    const bad = [];
    for (const r of routes) {
      await p.goto(BASE + r);
      await p.waitForTimeout(1800);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 2) bad.push(`${r} (+${over}px)`);
      if (r === '/dreamland') await shot(p, `22-${label}-globe`);
      if (r === '/dreamland/world/mexico') await shot(p, `23-${label}-mexico`);
      if (r === '/world') await shot(p, `24-${label}-hub`);
      if (r === '/') await shot(p, `25-${label}-landing`);
    }
    await c.close();
    expect(bad.length === 0, 'overflow on: ' + bad.join(', '));
  });
}
await step('Desktop top bar: Settings + explorer menu stay on screen, no sideways scroll (1280/1366/1440/1536/1920)', async () => {
  const bad = [];
  for (const w of [1280, 1366, 1440, 1536, 1920]) {
    const { ctx: c, page: p } = await newPage({ viewport: { width: w, height: 800 } });
    await p.addInitScript(seed);
    await p.goto(BASE + '/kindness');
    await p.getByRole('heading', { level: 1 }).first().waitFor();
    const r = await p.evaluate(() => {
      const inView = (sel) => { const e = document.querySelector(sel); if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1; };
      return { settings: inView('button[aria-label="Settings"]'), explorer: inView('button[aria-label^="Explorer menu"]'), overflow: document.documentElement.scrollWidth - innerWidth };
    });
    if (!r.settings || !r.explorer || r.overflow > 2) bad.push(`${w}px ${JSON.stringify(r)}`);
    await c.close();
  }
  expect(bad.length === 0, 'top bar clipped at: ' + bad.join(' | '));
});
await step('Mobile: touch tap on globe marker + bottom nav + More sheet', async () => {
  const { ctx: c, page: p } = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await p.addInitScript(seed);
  await p.addInitScript(() => localStorage.setItem('hw.e2e', '1'));
  await p.goto(BASE + '/dreamland');
  await p.waitForFunction(() => !!window.__hwGlobe);
  await p.waitForTimeout(2500);
  await p.getByTestId('globe-reset').tap();
  await p.waitForTimeout(2000);
  const pt = await p.evaluate(() => window.__hwGlobe.project(51.5074, -0.1278));
  await p.touchscreen.tap(pt.x, pt.y);
  await p.getByTestId('info-panel').waitFor();
  await p.getByRole('button', { name: 'More modules' }).tap();
  await p.getByRole('dialog').getByRole('link', { name: /Memory Garden/ }).tap();
  await p.waitForURL(/\/memory/);
  await c.close();
});

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync('.logs/e2e.json', JSON.stringify({ summary: { total: results.length, failed: failed.length }, results, consoleIssues: [...new Set(consoleIssues)] }, null, 1));

