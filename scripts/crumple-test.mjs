import { chromium } from 'playwright';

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
await page.waitForTimeout(1500);

await page.click('.panel:nth-child(5)'); // crumple
await page.waitForTimeout(1600);

const c = await page.locator('.cloth-host canvas').boundingBox();
const cx = c.x + c.width / 2;
const cy = c.y + c.height / 2.3;

// hold-crush in two spots, with slight circular motion like a real user
await page.mouse.move(cx, cy);
await page.mouse.down();
for (let t = 0; t < 28; t++) {
  await page.mouse.move(cx + Math.cos(t / 4) * 30, cy + Math.sin(t / 4) * 30);
  await page.waitForTimeout(60);
}
await page.mouse.up();
await page.screenshot({ path: 'shots/08-crumple-mid.png' });
console.log('after hold 1:', await page.locator('.hud-text').textContent());

await page.mouse.move(cx - 60, cy + 170);
await page.mouse.down();
for (let t = 0; t < 28; t++) {
  await page.mouse.move(cx - 60 + Math.cos(t / 4) * 30, cy + 170 + Math.sin(t / 4) * 30);
  await page.waitForTimeout(60);
}
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: 'shots/09-crumple-late.png' });
console.log('after hold 2:', await page.locator('.hud-text').textContent());

await browser.close();
