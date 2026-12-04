// Dev-only visual check for the festival harness at /dev/festival. Not part of the production checks.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const area = process.env.AREA ?? 'garden';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('.logs/festival', { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.addInitScript(() => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });

  await page.goto(`${BASE}/dev/festival?area=${area}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /^Start/ }).click();
  const wait1 = Number(process.env.WAIT1 ?? 4000);
  const wait2 = Number(process.env.WAIT2 ?? 3000);
  await page.waitForTimeout(wait1);
  await page.screenshot({ path: `.logs/festival/${area}-1.png` });
  await page.waitForTimeout(wait2);
  await page.screenshot({ path: `.logs/festival/${area}-2.png` });

  console.log(JSON.stringify({ area, errors }, null, 2));
} finally {
  await browser.close();
}
