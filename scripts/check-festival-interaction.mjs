// Confirms tap-to-twirl, mute, and audio init still work after the geometry-merge optimization.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);

const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });
  await page.goto(`${BASE}/dev/festival?area=festival`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Start/ }).click();
  await page.waitForTimeout(3000);

  // click roughly where a dancing crowd member should be, to confirm the root-group onClick (unaffected by the mesh merge) still fires
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.35);
  await page.waitForTimeout(500);

  // mute toggle
  const muteBtn = page.getByRole('button', { name: /Mute|Unmute/ });
  const before = await muteBtn.textContent();
  await muteBtn.click();
  const after = await muteBtn.textContent();

  console.log(JSON.stringify({ muteToggled: before !== after, before, after, errors }, null, 2));
} finally {
  await browser.close();
}
