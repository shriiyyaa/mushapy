// Tour all five cartridges: menu, then each game's start + a few seconds of play.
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

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(3400);
await page.screenshot({ path: 'shots/a0-menu.png' });

// CAPY QUEST: play, bonk blocks, try secret pipe
await page.keyboard.press('Enter');
await page.waitForTimeout(1000);
for (let i = 0; i < 8; i++) {
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/a1-quest.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(700);

// JUNGLE STORM
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await page.keyboard.press('Space'); // start
await page.waitForTimeout(400);
for (let i = 0; i < 6; i++) {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('x');
  await page.waitForTimeout(500);
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/a2-storm.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(700);

// IRON TANKS
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await page.keyboard.press('Space'); // start
await page.waitForTimeout(500);
for (let i = 0; i < 6; i++) {
  await page.keyboard.down(['ArrowUp', 'ArrowLeft', 'ArrowUp'][i % 3]);
  await page.keyboard.press('Space');
  await page.waitForTimeout(450);
  await page.keyboard.up(['ArrowUp', 'ArrowLeft', 'ArrowUp'][i % 3]);
}
await page.screenshot({ path: 'shots/a3-tanks.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(700);

// CIRCUS CAPY
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await page.keyboard.press('Space'); // start
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(700);
  await page.keyboard.press('Space');
}
await page.screenshot({ path: 'shots/a4-circus.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(600);

await browser.close();
console.log('done');
