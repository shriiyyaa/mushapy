// Boot the console, browse the menu, play Capy Quest with the keyboard.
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
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('PAGE EXCEPTION>', e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/r1-boot.png' });
await page.waitForTimeout(2200);
await page.screenshot({ path: 'shots/r2-menu.png' });

// launch CAPY QUEST (first entry)
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/r3-game-start.png' });

// walk right and hop for a while
for (let i = 0; i < 10; i++) {
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(650);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/r4-mid-level.png' });

// keep going
for (let i = 0; i < 14; i++) {
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/r5-late-level.png' });

// back to menu via ESC, then check Mushroom Land entry
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForTimeout(2000);
await page.screenshot({ path: 'shots/r6-mushland.png' });

await browser.close();
console.log('done');
