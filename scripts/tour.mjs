import { chromium } from 'playwright';

async function launch() {
  const opts = { headless: false, slowMo: 90, args: ['--start-maximized'] };
  for (const channel of ['chrome', 'msedge']) {
    try { return await chromium.launch({ ...opts, channel }); } catch {}
  }
  return chromium.launch(opts);
}

const browser = await launch();
const ctx = await browser.newContext({ viewport: null });
const p = await ctx.newPage();
const log = (s) => console.log('[tour]', s);

const open = async (title) => {
  await p.waitForSelector('.menu-title', { timeout: 10000 });
  await p.click(`button:has-text("${title}")`);
};
const hold = async (key, ms) => { await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); };

await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
log('boot'); await p.waitForTimeout(3000);
log('menu'); await p.waitForTimeout(2000);

// CAPY QUEST
log('CAPY QUEST'); await open('CAPY QUEST'); await p.waitForTimeout(800);
for (let i = 0; i < 5; i++) { await hold('ArrowRight', 700); await p.keyboard.press('Space'); await p.waitForTimeout(250); }
await p.waitForTimeout(600); await p.keyboard.press('Escape');

// CAPY VOLLEY
log('CAPY VOLLEY'); await open('CAPY VOLLEY'); await p.waitForTimeout(2500); // watch title demo
await p.keyboard.press('1'); await p.waitForTimeout(400);
for (let i = 0; i < 6; i++) { const k = i % 2 ? 'ArrowRight' : 'ArrowLeft'; await hold(k, 350); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300); }
await p.waitForTimeout(600); await p.keyboard.press('Escape');

// CAPY RIDERS
log('CAPY RIDERS'); await open('CAPY RIDERS'); await p.waitForTimeout(1800);
await p.keyboard.press('3'); await p.keyboard.press('3'); await p.waitForTimeout(500); // P3 -> CPU
for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowDown'); // to START
await p.keyboard.press('Enter'); await p.waitForTimeout(600);
for (const k of ['d', 's', 'a', 'w', 'd', 's', 'd']) { await p.keyboard.press(k); await p.waitForTimeout(450); }
await p.waitForTimeout(800); await p.keyboard.press('Escape');

// IRON TANKS
log('IRON TANKS'); await open('IRON TANKS'); await p.waitForTimeout(1600);
await p.keyboard.press('Space'); await p.waitForTimeout(500);
for (let i = 0; i < 7; i++) { const k = ['ArrowUp','ArrowLeft','ArrowRight','ArrowUp'][i % 4]; await hold(k, 400); await p.keyboard.press('Space'); await p.waitForTimeout(300); }
await p.waitForTimeout(600); await p.keyboard.press('Escape');

// CAPY RUN 3D
log('CAPY RUN 3D'); await open('CAPY RUN 3D'); await p.waitForTimeout(3200); // lazy load + ready
await p.keyboard.press('Space'); await p.waitForTimeout(800);
for (let i = 0; i < 10; i++) { await p.keyboard.press(['ArrowLeft','ArrowRight','Space','ArrowRight'][i % 4]); await p.waitForTimeout(450); }
await p.waitForTimeout(800); await p.click('.back-btn');

log('TOUR DONE - parked on menu. Take the keyboard and play! Close the window when done.');
await new Promise(() => {}); // keep the window open for you
