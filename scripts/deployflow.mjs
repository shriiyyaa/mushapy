import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('shots/flow', { recursive: true });
async function launch(){for(const c of ['chrome','msedge']){try{return await chromium.launch({channel:c})}catch{}}return chromium.launch();}
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });

const pageErrors = [], consoleErrors = [], failed = [];
p.on('pageerror', e => pageErrors.push(e.message));
p.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
p.on('requestfailed', r => failed.push(`${r.url()} (${r.failure()?.errorText})`));

const shot = (n) => p.screenshot({ path: `shots/flow/${n}.png` });
const toMenu = async () => { await p.waitForSelector('.menu-title', { timeout: 8000 }); };
const open = async (title) => { await p.click(`button:has-text("${title}")`); };

const URL = 'http://localhost:4173/';
await p.goto(URL, { waitUntil: 'networkidle' });

// 1. BOOT
await p.waitForTimeout(600); await shot('01-boot');
// 2. MENU
await toMenu(); await shot('02-menu');

// 3. CAPY QUEST
await open('CAPY QUEST'); await p.waitForTimeout(700);
for (let i=0;i<8;i++){ await p.keyboard.down('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.press('Space'); await p.waitForTimeout(180);} 
await p.keyboard.up('ArrowRight'); await shot('03-quest');
await p.keyboard.press('Escape'); await toMenu();

// 4. CAPY VOLLEY
await open('CAPY VOLLEY'); await p.waitForTimeout(700); await shot('04-volley-demo');
await p.keyboard.press('1'); await p.waitForTimeout(500);
for (let i=0;i<8;i++){ const k=i%2?'ArrowRight':'ArrowLeft'; await p.keyboard.down(k); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(260); await p.keyboard.up(k);} 
await shot('05-volley-play');
await p.keyboard.press('Escape'); await toMenu();

// 5. CAPY RIDERS
await open('CAPY RIDERS'); await p.waitForTimeout(500); await shot('06-riders-lobby');
await p.keyboard.press('3'); await p.keyboard.press('3'); // P3 -> cpu
await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); // START
await p.keyboard.press('Enter'); await p.waitForTimeout(500);
for (const k of ['d','s','a','w','d','s']) { await p.keyboard.press(k); await p.waitForTimeout(350);} 
await shot('07-riders-play');
await p.keyboard.press('Escape'); await toMenu();

// 6. IRON TANKS
await open('IRON TANKS'); await p.waitForTimeout(600); await shot('08-tanks-ready');
await p.keyboard.press('Space'); await p.waitForTimeout(500);
for (let i=0;i<8;i++){ const k=['ArrowUp','ArrowLeft','ArrowRight','ArrowUp'][i%4]; await p.keyboard.down(k); await p.keyboard.press('Space'); await p.waitForTimeout(300); await p.keyboard.up(k);} 
await shot('09-tanks-play');
await p.keyboard.press('Escape'); await toMenu();

// 7. CAPY RUN 3D (lazy chunk)
await open('CAPY RUN 3D'); await p.waitForTimeout(3000); await shot('10-run3d-ready');
await p.keyboard.press('Space'); await p.waitForTimeout(800);
for (let i=0;i<6;i++){ await p.keyboard.press(['ArrowLeft','ArrowRight','Space'][i%3]); await p.waitForTimeout(350);} 
await shot('11-run3d-play');
// test the on-screen back button returns to menu
await p.click('.back-btn'); await toMenu(); await shot('12-back-to-menu');

console.log('=== DEPLOYMENT FLOW REPORT ===');
console.log('pageErrors:', pageErrors.length, pageErrors);
console.log('consoleErrors:', consoleErrors.length, consoleErrors);
console.log('failedRequests:', failed.length, failed);
console.log('flow completed OK');
await b.close();
