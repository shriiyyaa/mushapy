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
await p.evaluate(() => localStorage.removeItem('forage-save-v1'));
await p.reload({ waitUntil: 'networkidle' });
await p.waitForTimeout(700);
await p.click('.ws-story');
await p.waitForTimeout(1000);
await p.screenshot({ path: 'shots/mush-garden-tabs.png' });

// switch to Forage
await p.click('.mw-tabs .mw-tab:nth-child(2)');
await p.waitForTimeout(700);
await p.screenshot({ path: 'shots/forage-play.png' });

// answer (forage)
await p.click('.fg-btn.forage');
await p.waitForTimeout(500);
await p.screenshot({ path: 'shots/forage-reveal.png' });

// next a few times, answering, to learn some species
for (let i = 0; i < 6; i++) {
  const next = await p.$('.fg-reveal .fg-btn.forage');
  if (next) { await next.click(); await p.waitForTimeout(250); }
  const forage = await p.$('.fg-actions .fg-btn.forage');
  if (forage) { await forage.click(); await p.waitForTimeout(250); }
}
// open field guide
const gb = await p.$('.fg-guidebtn');
if (gb) { await gb.click(); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/forage-guide.png' }); }

await b.close();
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO CONSOLE ERRORS');
