// Extract an X thread with a real browser.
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
const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } });
try {
  await page.goto('https://x.com/ParamSiddh/status/2064938898049184180', {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  });
  await page.waitForTimeout(6000);

  for (let i = 0; i < 6; i++) {
    const texts = await page.$$eval('[data-testid="tweetText"]', (els) =>
      els.map((e) => e.innerText),
    );
    console.log(`--- pass ${i}: ${texts.length} tweets ---`);
    for (const t of texts) console.log(t.replace(/\n/g, ' | '));
    await page.screenshot({ path: `shots/thread-${i}.png` });
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(2500);
  }
} catch (e) {
  console.error('ERR', e.message);
  await page.screenshot({ path: 'shots/thread-err.png' });
}
await browser.close();
