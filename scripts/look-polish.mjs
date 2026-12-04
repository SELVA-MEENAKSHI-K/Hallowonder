// Visual polish-pass check: desktop glade richness and the mobile Pond tray-collapse fix.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
setTimeout(() => { console.log('HARD TIMEOUT'); process.exit(3); }, 60000);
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
}

// Desktop: the five stations, richer glade.
{
  const { ctx, page, issues } = await open({ viewport: { width: 1440, height: 900 } });
  await hatchGhost(page);
  await page.getByTestId('dock-toggle').click();
  for (const [id, shot] of [['nest', '01-nest'], ['pond', '02-pond'], ['tree', '03-tree'], ['floor', '04-floor'], ['meadow', '05-meadow']]) {
    await page.getByTestId(`station-${id}`).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `e2e-screens/happyhaunts/polish-${shot}.png` });
  }
  console.log('desktop issues:', JSON.stringify(issues));
  await ctx.close();
}

// Mobile: the Pond station, tray collapsed by default, character visible, then expand.
try {
  console.log('mobile: opening...');
  const { ctx, page, issues } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  console.log('mobile: hatching...');
  await hatchGhost(page);
  console.log('mobile: hatched, opening dock...');
  await page.getByTestId('dock-toggle').click();
  console.log('mobile: clicking station-pond...');
  await page.getByTestId('station-pond').click();
  await page.waitForTimeout(1500);
  console.log('mobile: at pond.');
  await page.screenshot({ path: 'e2e-screens/happyhaunts/polish-06-mobile-pond-collapsed.png' });
  const trayVisible = await page.getByTestId('station-tray').isVisible();
  const toggleCount = await page.locator('[data-testid=tray-toggle]').count();
  const toggleVisible = toggleCount > 0 ? await page.getByTestId('tray-toggle').isVisible().catch((e) => `ERR:${e}`) : false;
  console.log('mobile pond: tray visible =', trayVisible, 'toggle count =', toggleCount, 'toggle visible =', toggleVisible);
  if (toggleVisible === true) {
    await page.getByTestId('tray-toggle').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'e2e-screens/happyhaunts/polish-07-mobile-pond-expanded.png' });
    const sliderVisible = await page.locator('#shape-height').isVisible().catch(() => false);
    console.log('after expanding, height slider visible =', sliderVisible);
  }
  console.log('mobile issues:', JSON.stringify(issues));
  await ctx.close();
} catch (e) {
  console.log('MOBILE SECTION ERROR:', String(e.message || e).slice(0, 500));
}

console.log('all done');
await browser.close();
process.exit(0);
