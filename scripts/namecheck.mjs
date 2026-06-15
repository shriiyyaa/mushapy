import { chromium } from 'playwright';
async function launch() {
  for (const c of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel: c }); } catch { /* next */ }
  }
  return chromium.launch();
}
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto('http://localhost:5174/');
// simulate a returning, already-named user
await p.evaluate(() =>
  localStorage.setItem('capy-anthology-v3', JSON.stringify({ named: true, names: { A: 'Capy', B: 'Mushy' }, story: 'comedy', node: 'start', theme: 'comedy', done: [] })),
);
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(800);
await p.click('.ws-story');
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots/story-entry.png' });
await b.close();
console.log('done');
