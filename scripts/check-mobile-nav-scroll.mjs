import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);

const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });
  await page.goto(`${BASE}/happyhaunts`, { waitUntil: 'networkidle' });
  await page.getByTestId('enter-festival').click();
  await page.waitForTimeout(2000);
  // scroll the nav dock and click the finale button even though it starts off-screen
  const finaleBtn = page.getByTestId('area-finale');
  await finaleBtn.scrollIntoViewIfNeeded();
  const visible = await finaleBtn.isVisible();
  await finaleBtn.click();
  await page.waitForTimeout(1500);
  const area = await page.evaluate(() => document.querySelector('[data-testid="festival-nav"] [aria-current="step"]')?.textContent);
  console.log(JSON.stringify({ finaleButtonVisible: visible, currentArea: area }));
} finally {
  await browser.close();
}
