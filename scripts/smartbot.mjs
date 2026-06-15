// Smart playtest bot: reads game state, steers toward the best mushroom.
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
await page.waitForTimeout(2000);
await page.click('.btn-main');
await page.waitForTimeout(300);

// drive with a pointer that chases the best pad above the player
await page.mouse.move(640, 400);
await page.mouse.down();

const start = Date.now();
let frames = 0;
while (Date.now() - start < 30000) {
  const state = await page.evaluate(() => {
    const ml = window.__ml;
    if (!ml) return null;
    const { player, pads } = ml;
    // choose the closest pad above the player, prefer golden
    let best = null;
    let bestCost = Infinity;
    for (const p of pads) {
      const dy = p.y - player.y;
      if (dy > 0.3 && dy < 3.2) {
        const cost = Math.abs(p.x - player.x) - (p.kind === 1 ? 3 : 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = p;
        }
      }
    }
    return {
      px: player.x,
      py: player.y,
      targetX: best ? best.x : player.x,
      over: document.querySelector('.card h2') !== null,
    };
  });
  if (!state) break;
  if (state.over) break;
  // pointer x maps linearly to world (WORLD_HALF+1.5 = 10 at edges)
  const screenX = ((state.targetX / 10) * 0.5 + 0.5) * 1280;
  await page.mouse.move(Math.max(5, Math.min(1275, screenX)), 400);
  frames++;
  if (frames === 120 || frames === 400) {
    await page.screenshot({ path: `shots/sb-${frames}.png` });
  }
  await page.waitForTimeout(33);
}
await page.mouse.up();

const over = await page.locator('.card h2').textContent().catch(() => null);
const hud = await page.locator('.hud-score').textContent().catch(() => null);
console.log('RESULT over:', over, '| hud:', hud);
await page.screenshot({ path: 'shots/sb-final.png' });
await browser.close();
