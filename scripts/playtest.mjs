// Automated playtest: start a run, steer, capture frames + score.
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
page.on('console', (m) => {
  if (m.type() === 'error') console.log('PAGE ERROR>', m.text());
});
page.on('pageerror', (e) => console.log('PAGE EXCEPTION>', e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/g1-title.png' });

await page.click('.btn-main');
await page.waitForTimeout(700);
await page.screenshot({ path: 'shots/g2-start.png' });

// steer around for a while
const dirs = ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft'];
for (let i = 0; i < dirs.length; i++) {
  await page.keyboard.down(dirs[i]);
  await page.waitForTimeout(900);
  await page.keyboard.up(dirs[i]);
  await page.waitForTimeout(300);
  if (i === 2 || i === 5) {
    await page.screenshot({ path: `shots/g3-play-${i}.png` });
    const score = await page.locator('.hud-score').textContent().catch(() => 'n/a');
    console.log(`score at step ${i}:`, score);
  }
}

// let it run hands-off until game over (or timeout)
const overCard = page.locator('.card h2');
try {
  await overCard.waitFor({ timeout: 25000 });
  console.log('game over, final:', await overCard.textContent());
  await page.screenshot({ path: 'shots/g4-over.png' });
} catch {
  console.log('no game over within 25s, still bouncing');
  const score = await page.locator('.hud-score').textContent().catch(() => 'n/a');
  console.log('current score:', score);
  await page.screenshot({ path: 'shots/g4-timeout.png' });
}

await browser.close();
console.log('done');
