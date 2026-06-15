// Playtest CAPY RUN 3D: launch from the menu, run, dodge a bit, capture frames.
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
await page.waitForTimeout(3400); // boot -> menu
await page.keyboard.press('ArrowDown'); // select CAPY RUN 3D
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/cr1-ready.png' });

await page.keyboard.press('Space'); // start
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/cr2-running.png' });

// dodge around for a while
const moves = ['ArrowLeft', 'ArrowRight', 'Space', 'ArrowRight', 'Space', 'ArrowLeft', 'Space', 'ArrowLeft', 'ArrowRight', 'Space'];
for (const m of moves) {
  await page.keyboard.press(m);
  await page.waitForTimeout(700);
}
await page.screenshot({ path: 'shots/cr3-mid.png' });

// keep dodging randomly until crash or timeout
for (let i = 0; i < 40; i++) {
  const over = await page.locator('.r3-title').textContent().catch(() => null);
  if (over === 'TRIPPED!') break;
  await page.keyboard.press(['ArrowLeft', 'ArrowRight', 'Space'][(Math.random() * 3) | 0]);
  await page.waitForTimeout(450);
}
await page.screenshot({ path: 'shots/cr4-end.png' });
const score = await page.locator('.r3-line.gold').first().textContent().catch(() => 'still running');
console.log('result:', score);

await browser.close();
console.log('done');
