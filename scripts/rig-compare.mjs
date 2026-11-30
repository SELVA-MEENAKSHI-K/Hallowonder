// Proves a change to the shared character rig does not change how any friend is drawn.
// Usage:  node scripts/rig-compare.mjs before     (run BEFORE editing CharacterModel: saves a picture per species)
//         node scripts/rig-compare.mjs after      (run after: saves again)
//         node scripts/rig-compare.mjs compare    (compares before and after pixel by pixel; exit code 1 if anything differs)
// The pictures come from the dev rig lab (/dev/rig), which freezes the clock. Saved in .logs/rig/.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const MODE = process.argv[2] ?? 'compare';
const SPECIES = ['ghost', 'pumpkin', 'bat', 'cat', 'cloud', 'dragon'];
const exe = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
mkdirSync('.logs/rig', { recursive: true });
const gpuArgs = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl'];
const browser = await chromium.launch({ executablePath: exe, args: gpuArgs });
const lines = [];

async function shoot(name, species, extra = '') {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    localStorage.setItem('hw.e2e', '1');
    localStorage.setItem('hw.v1.profiles', JSON.stringify([{ id: 'ex_f', nickname: 'Starry', avatar: 'x', createdAt: 1, consentAt: 1 }]));
    localStorage.setItem('hw.v1.current', 'ex_f');
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/dev/rig?species=${species}${extra}`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('rig-lab').waitFor();
  await page.waitForFunction(() => window.__hwRigReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const el = page.getByTestId('rig-lab');
  await el.screenshot({ path: name });
  await ctx.close();
}

if (MODE === 'before' || MODE === 'after') {
  for (const sp of SPECIES) await shoot(`.logs/rig/${MODE}-${sp}.png`, sp);
  lines.push(`saved ${SPECIES.length} ${MODE} pictures`);
} else if (MODE === 'shaped') {
  // not a comparison: pictures of the HappyHaunts moulding options on every species, to look at
  for (const sp of SPECIES) await shoot(`.logs/rig/shaped-${sp}.png`, sp, '&mode=shaped');
  // the same options on pale bodies (cream, white, mint), to check that paint stays readable
  for (const [name, hex] of [['cream', 'fff2c0'], ['white', 'f4f0ff'], ['mint', 'c8f2e0']]) await shoot(`.logs/rig/shaped-pale-${name}.png`, 'ghost', `&mode=shaped&color=${hex}`);
  lines.push(`saved ${SPECIES.length} shaped pictures and 3 pale-colour pictures`);
} else if (MODE === 'compare') {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  let bad = 0;
  for (const sp of SPECIES) {
    const a = readFileSync(`.logs/rig/before-${sp}.png`).toString('base64');
    const b = readFileSync(`.logs/rig/after-${sp}.png`).toString('base64');
    const r = await page.evaluate(async ([a, b]) => {
      const load = async (s) => {
        const bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const cv = document.createElement('canvas');
        cv.width = bmp.width;
        cv.height = bmp.height;
        const g = cv.getContext('2d');
        g.drawImage(bmp, 0, 0);
        return g.getImageData(0, 0, cv.width, cv.height);
      };
      const A = await load(a);
      const B = await load(b);
      if (A.width !== B.width || A.height !== B.height) return { size: false };
      let diff = 0;
      let max = 0;
      for (let i = 0; i < A.data.length; i += 4) {
        const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
        if (d > 0) diff++;
        if (d > max) max = d;
      }
      return { size: true, diff, max, total: A.width * A.height };
    }, [a, b]);
    const ok = r.size && r.diff === 0;
    if (!ok) bad++;
    lines.push(`${ok ? 'SAME ' : 'DIFF '} ${sp.padEnd(8)} ${r.size ? `${r.diff} of ${r.total} pixels differ (largest channel change ${r.max})` : 'picture sizes differ'}`);
  }
  lines.push(bad ? `${bad} species differ` : 'every species is identical to the pixel');
  writeFileSync('.logs/rig-compare.txt', lines.join('\n'));
  console.log(lines.join('\n'));
  await browser.close();
  process.exit(bad ? 1 : 0);
}
writeFileSync('.logs/rig-compare.txt', lines.join('\n'));
console.log(lines.join('\n'));
await browser.close();
