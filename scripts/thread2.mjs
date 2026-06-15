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
const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } });
await page.goto('https://x.com/ParamSiddh/status/2064938898049184180', {
  waitUntil: 'domcontentloaded',
  timeout: 45000,
});
await page.waitForTimeout(5000);

// click "Read 9 replies"
try {
  await page.getByText('Read 9 replies').click({ timeout: 5000 });
  console.log('clicked replies expander');
} catch {
  console.log('no expander clickable');
}
await page.waitForTimeout(5000);

for (let i = 0; i < 8; i++) {
  const texts = await page.$$eval('[data-testid="tweetText"]', (els) =>
    els.map((e) => e.innerText),
  );
  console.log(`--- pass ${i}: ${texts.length} tweets ---`);
  for (const t of texts) console.log('TWEET>>', t.replace(/\n/g, ' | '));
  await page.screenshot({ path: `shots/thread2-${i}.png` });
  await page.mouse.wheel(0, 1400);
  await page.waitForTimeout(2200);
}
await browser.close();
