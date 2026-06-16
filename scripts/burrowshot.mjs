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
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
const base = 'http://localhost:5173/';
await p.goto(base, { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.removeItem('burrow-save-v1'));
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(700);
await p.click('.ws-story');
await p.waitForTimeout(1200);
await p.screenshot({ path: 'shots/burrow-day.png' });

const canvas = await p.$('.burrow-canvas');
const box = await canvas.boundingBox();
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
// pet Capy a few times (Capy is left-of-center, lower)
for (let i = 0; i < 6; i++) { await p.mouse.click(cx - box.width * 0.06, cy + box.height * 0.04); await p.waitForTimeout(120); }
await p.waitForTimeout(300);
await p.screenshot({ path: 'shots/burrow-pet.png' });

// feed
await p.click('.burrow-tool:nth-child(2)');
for (let i = 0; i < 5; i++) { await p.mouse.click(cx + box.width * 0.18, box.y + box.height * 0.25); await p.waitForTimeout(220); }
await p.waitForTimeout(400);
await p.screenshot({ path: 'shots/burrow-feed.png' });

// night
await p.click('.burrow-top .burrow-icon:nth-child(1)');
await p.waitForTimeout(1100);
await p.screenshot({ path: 'shots/burrow-night.png' });

await b.close();
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO CONSOLE ERRORS');
