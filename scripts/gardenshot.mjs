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

// 1) a grown, glowing garden via a pre-seeded save
await p.goto(base, { waitUntil: 'networkidle' });
await p.evaluate(() => {
  const past = Date.now() - 40000;
  const now = Date.now();
  const plots = [
    { sp: 0, planted: past, boost: 0, popped: true },
    { sp: 2, planted: past, boost: 0, popped: true },
    { sp: 4, planted: past, boost: 0, popped: true },
    { sp: 5, planted: past, boost: 0, popped: true },
    { sp: 1, planted: past, boost: 0, popped: true },
    { sp: 3, planted: past, boost: 0, popped: true },
    { sp: 0, planted: now - 9000, boost: 0, popped: false },
    { sp: 0, planted: 0, boost: 0, popped: false },
  ];
  localStorage.setItem('garden-save-v1', JSON.stringify({ plots, discovered: ['red', 'pink', 'blue', 'gold', 'purple', 'mint'], night: false, music: false }));
});
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(700);
await p.click('.ws-story');
await p.waitForTimeout(1400);
await p.screenshot({ path: 'shots/garden-grown.png' });

// night
await p.click('.burrow-top .burrow-icon:nth-child(1)');
await p.waitForTimeout(1100);
await p.screenshot({ path: 'shots/garden-night.png' });

// 2) fresh empty garden, then plant + water a couple
await p.evaluate(() => localStorage.removeItem('garden-save-v1'));
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(700);
await p.click('.ws-story');
await p.waitForTimeout(900);
const canvas = await p.$('.burrow-canvas');
const box = await canvas.boundingBox();
const at = (vx, vy) => ({ x: box.x + (vx / 960) * box.width, y: box.y + (vy / 600) * box.height });
// plant in a few plots (plant tool is default)
for (const [vx, vy] of [[196, 416], [372, 432], [588, 432], [404, 290], [556, 290]]) {
  const pt = at(vx, vy);
  await p.mouse.click(pt.x, pt.y);
  await p.waitForTimeout(150);
}
// water tool, water them a few times to push growth
await p.click('.burrow-tool:nth-child(2)');
for (let r = 0; r < 3; r++) {
  for (const [vx, vy] of [[196, 416], [372, 432], [588, 432]]) {
    const pt = at(vx, vy);
    await p.mouse.click(pt.x, pt.y);
    await p.waitForTimeout(90);
  }
}
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots/garden-fresh.png' });

await b.close();
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO CONSOLE ERRORS');
