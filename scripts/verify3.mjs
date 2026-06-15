// Verify Jungle Storm, Iron Tanks, Circus Capy by clicking menu entries directly.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('shots', { recursive: true });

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
page.on('pageerror', (e) => console.log('PAGE EXCEPTION>', e.message));

const open = async (title) => {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3200);
  await page.getByText(title, { exact: false }).click();
  await page.waitForTimeout(900);
};

// JUNGLE STORM
await open('JUNGLE STORM');
await page.keyboard.press('Space');
await page.waitForTimeout(500);
for (let i = 0; i < 7; i++) {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('x');
  await page.waitForTimeout(420);
  await page.keyboard.press('Space');
  await page.waitForTimeout(220);
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/v-storm.png' });

// IRON TANKS
await open('IRON TANKS');
await page.keyboard.press('Space');
await page.waitForTimeout(600);
const seq = ['ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowUp'];
for (const k of seq) {
  await page.keyboard.down(k);
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await page.keyboard.up(k);
}
await page.screenshot({ path: 'shots/v-tanks.png' });

// CIRCUS CAPY
await open('CIRCUS CAPY');
await page.keyboard.press('Space');
for (let i = 0; i < 7; i++) {
  await page.waitForTimeout(750);
  await page.keyboard.press('Space');
}
await page.screenshot({ path: 'shots/v-circus.png' });

await browser.close();
console.log('done');
