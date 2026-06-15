import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel }); } catch { /* next */ }
  }
  return chromium.launch();
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const base = 'http://localhost:5174/';
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/worlds.png` });

// Enter arcade -> Capy Catch
await page.click('.ws-arcade');
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/arcade-menu.png` });

// Click the CAPY CATCH card (find by text)
const catchCard = page.getByText('CAPY CATCH', { exact: false }).first();
await catchCard.click().catch(() => {});
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/catch-title.png` });

// Start the game
await page.keyboard.press('Space');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/catch-play.png` });

await browser.close();
console.log('done');
