// Screenshot the real, live /happyhaunts route (the festival, post-swap), not the dev harness.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('.logs/happyhaunts-live', { recursive: true });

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

  await page.goto(`${BASE}/happyhaunts`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.logs/happyhaunts-live/intro.png' });

  await page.getByTestId('enter-festival').click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: '.logs/happyhaunts-live/festival-area.png' });

  // switch area via the nav dock
  await page.getByTestId('area-dance').click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: '.logs/happyhaunts-live/dance-area.png' });

  await page.getByTestId('area-garden').click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: '.logs/happyhaunts-live/garden-area.png' });

  await page.getByTestId('area-singing').click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: '.logs/happyhaunts-live/singing-area.png' });

  // mobile check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '.logs/happyhaunts-live/mobile.png' });

  console.log(JSON.stringify({ errors }, null, 2));
} finally {
  await browser.close();
}
