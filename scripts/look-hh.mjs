// Quick visual look at the HappyHaunts glade during T5 development. Not the formal regression (see e2e-happyhaunts.mjs).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const ROUTE = process.env.ROUTE ?? '/happyhaunts';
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
page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && issues.push(m.text().slice(0, 300)));
page.on('pageerror', (e) => issues.push(String(e).slice(0, 300)));
await page.goto(BASE + ROUTE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
await page.screenshot({ path: `e2e-screens/happyhaunts/${process.env.PREFIX ?? 'look'}-1.png` });
console.log('issues:', JSON.stringify(issues));
await browser.close();
