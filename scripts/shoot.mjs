// Screenshot harness for the particle portfolio.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

async function launch() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      /* try next */
    }
  }
  return chromium.launch();
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2600);

await page.screenshot({ path: `${OUT}/01-hero-dark.png` });

// carve through the name with the cursor
await page.mouse.move(500, 420);
for (let i = 0; i <= 30; i++) {
  await page.mouse.move(500 + i * 20, 420 + Math.sin(i / 4) * 60);
  await page.waitForTimeout(16);
}
await page.screenshot({ path: `${OUT}/02-hero-carve.png` });

// click shockwave
await page.mouse.click(800, 430);
await page.waitForTimeout(350);
await page.screenshot({ path: `${OUT}/03-hero-shock.png` });

// scroll through sections
for (let s = 1; s <= 5; s++) {
  await page.evaluate((i) => window.scrollTo({ top: i * innerHeight }), s);
  await page.waitForTimeout(1700);
  await page.screenshot({ path: `${OUT}/0${s + 3}-section-${s}.png` });
}

// light theme hero
await page.evaluate(() => window.scrollTo({ top: 0 }));
await page.waitForTimeout(1200);
await page.click('.topbar-right .icon-btn:nth-child(2)');
await page.waitForTimeout(1600);
await page.screenshot({ path: `${OUT}/08-hero-light.png` });

await browser.close();
console.log('done');
