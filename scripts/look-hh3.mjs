// Walk through the whole journey once, screenshotting each station, for a quick visual pass during T5/T6-T10 development.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('e2e-screens/happyhaunts', { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  localStorage.setItem('hw.e2e', '1');
  localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
  localStorage.setItem('hw.v1.current', 'ex_f');
});
const page = await ctx.newPage();
const issues = [];
page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(m.text().slice(0, 400)));
page.on('pageerror', (e) => issues.push(String(e).slice(0, 400)));

await page.goto(BASE + '/happyhaunts?new=1', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2200);
await page.screenshot({ path: 'e2e-screens/happyhaunts/01-nest.png' });

// hatch by repeated press on the Warm button via the dock (keyboard-equivalent path)
await page.getByTestId('dock-toggle').click();
await page.getByTestId('dock-egg-ghost').click();
await page.waitForTimeout(300);
for (let i = 0; i < 7; i++) {
  await page.getByTestId('dock-warm-egg').click();
  await page.waitForTimeout(150);
}
await page.waitForTimeout(900);
await page.screenshot({ path: 'e2e-screens/happyhaunts/02-hatched.png' });

await page.getByTestId('station-pond').click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'e2e-screens/happyhaunts/03-pond.png' });

await page.getByTestId('station-tree').click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'e2e-screens/happyhaunts/04-tree.png' });

await page.getByTestId('station-floor').click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'e2e-screens/happyhaunts/05-floor.png' });

await page.getByTestId('station-meadow').click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'e2e-screens/happyhaunts/06-meadow.png' });

console.log('issues during the journey walk-through:', JSON.stringify(issues, null, 1));
await browser.close();
