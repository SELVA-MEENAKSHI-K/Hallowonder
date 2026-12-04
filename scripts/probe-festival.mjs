// Dev-only perf probe reading for each festival area, using the existing window.__hwPerf pattern.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('.logs', { recursive: true });
const areas = ['festival', 'dance', 'singing', 'garden', 'finale'];

const tiers = process.env.LOW === '1' ? ['low'] : process.env.BOTH === '1' ? ['high', 'low'] : ['high'];
const viewport = process.env.MOBILE === '1' ? { width: 390, height: 844 } : { width: 1280, height: 800 };

const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const out = {};
  for (const tier of tiers) {
    out[tier] = {};
    for (const area of areas) {
      const page = await browser.newPage({ viewport });
      await page.addInitScript(() => {
        localStorage.setItem('hw.e2e', '1');
        localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
        localStorage.setItem('hw.v1.current', 'ex_f');
      });
      const qParam = tier === 'low' ? '&quality=low' : '';
      await page.goto(`${BASE}/dev/festival?area=${area}&debug=1${qParam}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: /^Start/ }).click();
      await page.waitForTimeout(6500); // let draw calls settle and the probe warm up
      const snap = await page.evaluate(() => window.__hwPerf ? { fps: window.__hwPerf.fps, maxCalls: window.__hwPerf.maxCalls, maxTriangles: window.__hwPerf.maxTriangles } : null);
      out[tier][area] = snap;
      await page.close();
    }
  }
  writeFileSync('.logs/festival-perf.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
} finally {
  await browser.close();
}
