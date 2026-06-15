// Verify CAPY VOLLEY (vs CPU) and CAPY RIDERS (lobby + match) render and play.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('shots', { recursive: true });

async function launch() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      /* next */
    }
  }
  return chromium.launch();
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('PAGE EXCEPTION>', e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(3200); // boot -> menu

// menu order: capy(0) volley(1) riders(2) tanks(3) run3d(4)

// ---- CAPY VOLLEY vs CPU ----
await page.keyboard.press('ArrowDown'); // -> volley
await page.keyboard.press('Enter'); // open volley select
await page.waitForTimeout(600);
await page.screenshot({ path: 'shots/v0-volley-select.png' });
await page.keyboard.press('1'); // 1 player vs CPU
await page.waitForTimeout(600);
// rally: move the left capy around and jump
for (let i = 0; i < 14; i++) {
  await page.keyboard.down(i % 2 ? 'd' : 'a');
  await page.keyboard.press('w');
  await page.waitForTimeout(280);
  await page.keyboard.up(i % 2 ? 'd' : 'a');
}
await page.screenshot({ path: 'shots/v1-volley-play.png' });
await page.keyboard.press('Escape');
await page.waitForTimeout(700);

// ---- CAPY RIDERS: lobby then a match (P1 human + P2 cpu default) ----
await page.keyboard.press('ArrowDown'); // sel back at volley(1) -> riders(2)
await page.keyboard.press('Enter'); // open riders lobby
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/r0-riders-lobby.png' });
// add a third rider (slot 3 -> cpu) to prove >2 players
await page.keyboard.press('3'); // slot3 off->human
await page.keyboard.press('3'); // human->cpu
await page.waitForTimeout(200);
// go to START and begin
await page.keyboard.press('ArrowDown'); // sel1
await page.keyboard.press('ArrowDown'); // sel2
await page.keyboard.press('ArrowDown'); // sel3
await page.keyboard.press('ArrowDown'); // sel4 = START
await page.keyboard.press('Enter');
await page.waitForTimeout(700);
// drive P1 with a few turns while bots play themselves
const turns = ['w', 'd', 's', 'a', 'w', 'd'];
for (const t of turns) {
  await page.keyboard.press(t);
  await page.waitForTimeout(450);
}
await page.screenshot({ path: 'shots/r1-riders-play.png' });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'shots/r2-riders-later.png' });
await page.keyboard.press('Escape');

await browser.close();
console.log('done');
