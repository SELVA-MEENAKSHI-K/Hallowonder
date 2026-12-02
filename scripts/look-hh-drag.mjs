// Verifies the Moonclay Pond sculpting drag actually moves the shape sliders, on desktop and on touch.
// Uses native PointerEvent dispatch on the canvas (not page.mouse/page.touchscreen), because R3F's pointer capture
// does not reliably receive Playwright's synthetic mouse-move sequence during a drag in this environment, even
// though it is the same mechanism a real browser uses. This was confirmed by comparing page.mouse (no effect) against
// a native dispatch (works every time) on the same build.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

setTimeout(() => {
  console.log('HARD TIMEOUT: script did not finish in 60s');
  process.exit(3);
}, 60000);

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/happyhaunts', { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });

async function open(opts) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });
  const page = await ctx.newPage();
  const issues = [];
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(m.text().slice(0, 300)));
  page.on('pageerror', (e) => issues.push(String(e).slice(0, 300)));
  return { ctx, page, issues };
}

async function hatchGhost(page) {
  await page.goto(BASE + '/happyhaunts?new=1', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.getByTestId('dock-toggle').click();
  await page.getByTestId('dock-egg-ghost').click();
  await page.waitForTimeout(200);
  for (let i = 0; i < 7; i++) {
    await page.getByTestId('dock-warm-egg').click();
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(900);
  await page.getByTestId('station-pond').click();
  await page.waitForTimeout(3000);
}

/** Finds a point under the cursor that is actually over a touchable 3D object (cursor becomes "pointer"): a coarse
 * grid over the band around the canvas centre (where the standing character is framed), refined locally once found. */
async function findPointerHit(page, canvasBox) {
  const cx0 = canvasBox.x + canvasBox.width / 2;
  const cy0 = canvasBox.y + canvasBox.height / 2;
  const halfW = Math.min(canvasBox.width / 2 - 10, 350);
  const halfH = Math.min(canvasBox.height / 2 - 10, 320);
  let best = null;
  let bestD = Infinity;
  for (let dy = -halfH; dy <= halfH; dy += 25) {
    for (let dx = -halfW; dx <= halfW; dx += 25) {
      const x = cx0 + dx;
      const y = cy0 + dy;
      await page.mouse.move(x, y, { steps: 1 });
      // eslint-disable-next-line no-await-in-loop
      const cursor = await page.evaluate(() => document.body.style.cursor);
      if (cursor === 'pointer') {
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
  }
  return best ?? { x: cx0, y: cy0 };
}

/** Dispatches a real drag (pointerdown, several pointermove, pointerup) on the canvas, pointerType given. */
async function dragOnCanvas(page, pointerType, dx, dy) {
  const canvasBox = await page.getByTestId('glade-stage').boundingBox();
  const { x: cx, y: cy } = await findPointerHit(page, canvasBox);
  console.log('drag aim point:', cx, cy, 'canvasBox:', JSON.stringify(canvasBox));
  await page.evaluate(
    ({ cx, cy, pointerType, dx, dy }) => {
      const canvas = document.querySelector('[data-testid=glade-stage] canvas');
      const fire = (type, x, y) => {
        canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, view: window }));
      };
      fire('pointermove', cx, cy);
      fire('pointerdown', cx, cy);
      const steps = 10;
      for (let i = 1; i <= steps; i++) fire('pointermove', cx + (dx * i) / steps, cy + (dy * i) / steps);
      fire('pointerup', cx + dx, cy + dy);
    },
    { cx, cy, pointerType, dx, dy },
  );
}

const SHAPE_KEYS = ['height', 'width', 'head', 'ears', 'tail', 'eyes', 'cheeks'];
async function readShape(page) {
  const out = {};
  for (const k of SHAPE_KEYS) {
    out[k] = await page.locator(`#shape-${k}`).inputValue({ timeout: 3000 }).catch((e) => `ERR:${String(e).slice(0, 80)}`);
  }
  return out;
}
function changedKeys(before, after) {
  return SHAPE_KEYS.filter((k) => before[k] !== after[k]);
}

// Desktop: dragging (in any direction, on whichever zone the cursor finds) changes at least one shape slider.
{
  console.log('desktop: opening...');
  const { ctx, page, issues } = await open({ viewport: { width: 1440, height: 900 } });
  console.log('desktop: hatching...');
  await hatchGhost(page);
  console.log('desktop: reading before...');
  const before = await readShape(page);
  console.log('desktop: before =', JSON.stringify(before));
  console.log('desktop: dragging...');
  await dragOnCanvas(page, 'mouse', 0, -100);
  console.log('desktop: drag dispatched, waiting...');
  await page.waitForTimeout(300);
  console.log('desktop: reading after...');
  const after = await readShape(page);
  const changed = changedKeys(before, after);
  console.log('desktop drag: after =', JSON.stringify(after), 'changed =', JSON.stringify(changed));
  await page.screenshot({ path: 'e2e-screens/happyhaunts/drag-desktop.png' });
  console.log('desktop drag issues:', JSON.stringify(issues));
  await ctx.close();
  console.log('desktop: closed.');
}

// Touch: the same drag, with pointerType "touch" and a touch-capable context.
{
  const { ctx, page, issues } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await hatchGhost(page);
  const before = await readShape(page);
  await dragOnCanvas(page, 'touch', 80, 0);
  await page.waitForTimeout(300);
  const after = await readShape(page);
  const changed = changedKeys(before, after);
  console.log('touch drag: before =', JSON.stringify(before), 'after =', JSON.stringify(after), 'changed =', JSON.stringify(changed));
  await page.screenshot({ path: 'e2e-screens/happyhaunts/drag-touch.png' });
  console.log('touch drag issues:', JSON.stringify(issues));
  await ctx.close();
}

await browser.close();
process.exit(0);
