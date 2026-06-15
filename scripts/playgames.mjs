import { chromium } from 'playwright';
async function launch() {
  for (const c of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel: c }); } catch { /* next */ }
  }
  return chromium.launch();
}
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = [];
p.on('pageerror', (e) => errs.push(`PAGEERROR ${e.message}`));
p.on('console', (m) => { if (m.type() === 'error') errs.push(`CONSOLE ${m.text()}`); });

const base = 'http://localhost:5174/';

async function playGame(title, keys) {
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  await p.click('.ws-arcade');
  await p.waitForTimeout(600);
  await p.getByText(title, { exact: false }).first().click().catch(() => {});
  await p.waitForTimeout(600);
  // start
  await p.keyboard.press('Enter');
  await p.keyboard.press('Space');
  await p.waitForTimeout(400);
  // play a bit
  for (let i = 0; i < 90; i++) {
    await p.keyboard.down(keys[i % keys.length]);
    await p.waitForTimeout(35);
    await p.keyboard.up(keys[i % keys.length]);
  }
  const file = title.toLowerCase().replace(/[^a-z]/g, '');
  await p.screenshot({ path: `shots/play-${file}.png` });
  console.log(`played ${title}`);
}

await playGame('CAPY VOLLEY', ['a', 'd', 'w']);
await playGame('IRON TANKS', ['ArrowUp', 'ArrowRight', ' ', 'ArrowDown', 'ArrowLeft']);
await playGame('CAPY RUN', ['ArrowLeft', 'ArrowRight', ' ']);

await b.close();
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO CONSOLE ERRORS');
