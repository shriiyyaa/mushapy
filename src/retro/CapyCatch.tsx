import { useEffect, useRef } from 'react';
import { chipInit, sfx } from './chip';

/**
 * CAPY CATCH: a sunny, light-themed catch game. Move the capybara's basket to
 * catch falling oranges (and the rare heart), but dodge the grumpy rocks.
 * Three rocks caught and it's over. Endless, speeds up as you score.
 *   move:  arrow keys / A D / drag
 *   start: space / enter / tap
 */

const VIEW_W = 640;
const VIEW_H = 360;
const CAP_W = 70;
const GROUND = VIEW_H - 44;

type Kind = 'orange' | 'rock' | 'heart' | 'gold';
interface Item {
  x: number;
  y: number;
  vy: number;
  kind: Kind;
  spin: number;
}

export default function CapyCatch({ onExit }: { onExit: () => void }) {
  const hostRef = useRef<HTMLCanvasElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const canvas = hostRef.current;
    if (!canvas) return;
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    const fit = () => {
      const s = Math.max(1, Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H));
      canvas.style.width = `${Math.round(VIEW_W * s)}px`;
      canvas.style.height = `${Math.round(VIEW_H * s)}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    const g = canvas.getContext('2d')!;

    let mode: 'title' | 'play' | 'over' = 'title';
    let score = 0;
    let best = Number(localStorage.getItem('capycatch-best') || 0);
    let lives = 3;
    let capX = VIEW_W / 2;
    let items: Item[] = [];
    let spawnT = 40;
    let frame = 0;
    let pop = 0; // basket bounce on a catch
    let combo = 0; // consecutive catches without a miss
    let mult = 1; // score multiplier, grows with the combo
    let showerT = 0; // frames left in an orange-shower bonus wave
    let nextShower = 200; // score that triggers the next shower
    let flash = 0; // "ORANGE SHOWER" banner timer
    let sparkles: { x: number; y: number; vx: number; vy: number; life: number; gold: boolean }[] = [];
    const keys = new Set<string>();
    let pointerX: number | null = null;

    const reset = () => {
      score = 0;
      lives = 3;
      items = [];
      sparkles = [];
      spawnT = 40;
      combo = 0;
      mult = 1;
      showerT = 0;
      nextShower = 200;
      flash = 0;
      capX = VIEW_W / 2;
      mode = 'play';
    };

    const burst = (x: number, y: number, n: number, gold: boolean) => {
      for (let s = 0; s < n; s++) {
        const a = Math.random() * 6.28;
        const sp = 1 + Math.random() * 2.4;
        sparkles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 16 + Math.random() * 10, gold });
      }
    };

    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === 'escape') {
        exitRef.current();
        return;
      }
      if (k === ' ' || k === 'enter') {
        if (mode !== 'play') {
          chipInit();
          reset();
          sfx.pause();
        }
      }
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    const toX = (clientX: number) => {
      const r = canvas.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * VIEW_W;
    };
    const pdown = (e: PointerEvent) => {
      pointerX = toX(e.clientX);
      if (mode !== 'play') {
        chipInit();
        reset();
      }
    };
    const pmove = (e: PointerEvent) => {
      if (pointerX !== null || e.pressure > 0 || e.buttons) pointerX = toX(e.clientX);
    };
    const pup = () => {
      pointerX = null;
    };
    canvas.addEventListener('pointerdown', pdown);
    canvas.addEventListener('pointermove', pmove);
    window.addEventListener('pointerup', pup);

    const speed = () => 1 + score / 350;

    const spawn = () => {
      let kind: Kind;
      if (showerT > 0) {
        // during a shower it rains oranges (and the odd golden one), never rocks
        kind = Math.random() < 0.14 ? 'gold' : 'orange';
      } else {
        const r = Math.random();
        if (r < 0.24) kind = 'rock';
        else if (r < 0.29) kind = 'gold';
        else if (r > 0.96) kind = 'heart';
        else kind = 'orange';
      }
      items.push({ x: 34 + Math.random() * (VIEW_W - 68), y: -22, vy: (1.7 + Math.random() * 1.3) * speed(), kind, spin: Math.random() * 6.28 });
    };

    const step = () => {
      frame++;
      if (pop > 0) pop -= 1;
      if (mode !== 'play') return;
      const sp = 6.5;
      if (keys.has('arrowleft') || keys.has('a')) capX -= sp;
      if (keys.has('arrowright') || keys.has('d')) capX += sp;
      if (pointerX !== null) capX += Math.max(-sp * 1.6, Math.min(sp * 1.6, pointerX - capX));
      capX = Math.max(CAP_W / 2, Math.min(VIEW_W - CAP_W / 2, capX));

      // trigger and run the orange-shower bonus wave
      if (showerT > 0) showerT--;
      if (score >= nextShower) {
        showerT = 150;
        flash = 80;
        nextShower += 250;
        sfx.power();
      }
      if (flash > 0) flash--;

      spawnT--;
      if (spawnT <= 0) {
        spawn();
        spawnT = showerT > 0 ? 11 : Math.max(20, 52 - score / 25);
      }

      // sparkle particles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life--;
        if (s.life <= 0) sparkles.splice(i, 1);
      }

      const top = GROUND - 30;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy;
        it.spin += 0.06;
        if (it.y > top - 14 && it.y < top + 30 && Math.abs(it.x - capX) < CAP_W / 2 + 8) {
          if (it.kind === 'orange' || it.kind === 'gold') {
            const gold = it.kind === 'gold';
            combo++;
            mult = Math.min(5, 1 + Math.floor(combo / 5));
            score += (gold ? 50 : 10) * mult;
            pop = gold ? 12 : 8;
            burst(it.x, it.y, gold ? 14 : 5, gold);
            if (gold) sfx.power();
            else sfx.coin();
          } else if (it.kind === 'heart') {
            lives = Math.min(5, lives + 1);
            pop = 8;
            burst(it.x, it.y, 6, false);
            sfx.power();
          } else {
            lives--;
            combo = 0;
            mult = 1;
            sfx.boom();
            if (lives <= 0) {
              mode = 'over';
              best = Math.max(best, score);
              localStorage.setItem('capycatch-best', String(best));
              sfx.die();
            }
          }
          items.splice(i, 1);
          continue;
        }
        if (it.y > VIEW_H + 30) {
          // dropping an orange breaks the combo, a rock falling away is fine
          if (it.kind === 'orange' || it.kind === 'gold') {
            combo = 0;
            mult = 1;
          }
          items.splice(i, 1);
        }
      }
    };

    // ---- drawing helpers ----
    const circle = (x: number, y: number, r: number, fill: string, stroke?: string, lw = 2) => {
      g.beginPath();
      g.arc(x, y, r, 0, 6.28);
      g.fillStyle = fill;
      g.fill();
      if (stroke) {
        g.lineWidth = lw;
        g.strokeStyle = stroke;
        g.stroke();
      }
    };
    const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left') => {
      g.font = `${size}px "Press Start 2P", monospace`;
      g.textAlign = align;
      g.textBaseline = 'alphabetic';
      g.fillStyle = color;
      g.fillText(s, x, y);
    };

    const drawOrange = (x: number, y: number, sp: number) => {
      circle(x, y, 13, '#ff9f33', '#5c3b16', 2.5);
      circle(x - 4, y - 4, 3.5, '#ffe3b0');
      g.save();
      g.translate(x, y - 13);
      g.rotate(-0.5 + Math.sin(sp) * 0.1);
      g.fillStyle = '#5fbf52';
      g.beginPath();
      g.ellipse(4, -2, 7, 3.5, 0, 0, 6.28);
      g.fill();
      g.restore();
    };
    const drawGold = (x: number, y: number, sp: number) => {
      // a glowing golden orange, worth a lot
      const gl = g.createRadialGradient(x, y, 0, x, y, 26);
      gl.addColorStop(0, 'rgba(255,224,120,0.85)');
      gl.addColorStop(1, 'rgba(255,224,120,0)');
      g.fillStyle = gl;
      g.beginPath();
      g.arc(x, y, 26, 0, 6.28);
      g.fill();
      circle(x, y, 13, '#ffcf3f', '#a9761a', 2.5);
      circle(x - 4, y - 4, 3.5, '#fff4cf');
      // four-point sparkle shine
      g.strokeStyle = '#fff7da';
      g.lineWidth = 2;
      const tw = 5 + Math.sin(sp * 2) * 2;
      g.beginPath();
      g.moveTo(x - tw - 6, y);
      g.lineTo(x + tw + 6, y);
      g.moveTo(x, y - tw - 6);
      g.lineTo(x, y + tw + 6);
      g.stroke();
      g.save();
      g.translate(x, y - 13);
      g.rotate(-0.5 + Math.sin(sp) * 0.1);
      g.fillStyle = '#5fbf52';
      g.beginPath();
      g.ellipse(4, -2, 7, 3.5, 0, 0, 6.28);
      g.fill();
      g.restore();
    };
    const drawHeart = (x: number, y: number) => {
      g.fillStyle = '#ff7da0';
      g.beginPath();
      g.moveTo(x, y + 5);
      g.bezierCurveTo(x - 14, y - 6, x - 7, y - 15, x, y - 6);
      g.bezierCurveTo(x + 7, y - 15, x + 14, y - 6, x, y + 5);
      g.fill();
    };
    const drawRock = (x: number, y: number, sp: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(sp) * 0.15);
      circle(0, 0, 13, '#8a8f99', '#4a4f59', 2.5);
      circle(-3, -3, 4, '#a6abb4');
      // grumpy face so it reads as "bad"
      g.strokeStyle = '#2c3038';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-7, -5);
      g.lineTo(-3, -3);
      g.moveTo(7, -5);
      g.lineTo(3, -3);
      g.stroke();
      g.fillStyle = '#2c3038';
      circle(-5, -1, 1.6, '#2c3038');
      circle(5, -1, 1.6, '#2c3038');
      g.beginPath();
      g.arc(0, 8, 4, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.restore();
    };

    const drawCapy = (x: number) => {
      const by = GROUND - 4 - (pop > 0 ? 3 : 0);
      const r = 28;
      const line = '#3a2a18';
      const cx = x;
      const cy = by - r * 0.95;
      // ears (rounded, with a soft inner shade)
      circle(cx - r * 0.66, cy - r * 0.62, r * 0.26, '#b88f60', line, 2.5);
      circle(cx + r * 0.66, cy - r * 0.62, r * 0.26, '#b88f60', line, 2.5);
      circle(cx - r * 0.66, cy - r * 0.58, r * 0.12, '#8f6a40');
      circle(cx + r * 0.66, cy - r * 0.58, r * 0.12, '#8f6a40');
      // chubby round body
      g.fillStyle = '#c79a68';
      g.strokeStyle = line;
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(cx, cy, r * 1.12, r * 1.02, 0, 0, 6.28);
      g.fill();
      g.stroke();
      // soft muzzle
      g.fillStyle = '#e9c79a';
      g.beginPath();
      g.ellipse(cx, cy + r * 0.34, r * 0.58, r * 0.44, 0, 0, 6.28);
      g.fill();
      // blush
      g.fillStyle = 'rgba(255,150,130,0.55)';
      g.beginPath();
      g.ellipse(cx - r * 0.58, cy + r * 0.16, r * 0.18, r * 0.11, 0, 0, 6.28);
      g.fill();
      g.beginPath();
      g.ellipse(cx + r * 0.58, cy + r * 0.16, r * 0.18, r * 0.11, 0, 0, 6.28);
      g.fill();
      // big round shiny eyes (kawaii, matching Capy Quest)
      circle(cx - r * 0.4, cy - r * 0.02, r * 0.17, line);
      circle(cx + r * 0.4, cy - r * 0.02, r * 0.17, line);
      circle(cx - r * 0.4 + r * 0.06, cy - r * 0.09, r * 0.06, '#ffffff');
      circle(cx + r * 0.4 + r * 0.06, cy - r * 0.09, r * 0.06, '#ffffff');
      // nose
      g.fillStyle = line;
      g.beginPath();
      g.ellipse(cx, cy + r * 0.3, r * 0.13, r * 0.09, 0, 0, 6.28);
      g.fill();
      // happy little smile
      g.strokeStyle = line;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx - r * 0.12, cy + r * 0.44, r * 0.12, 0, Math.PI);
      g.arc(cx + r * 0.12, cy + r * 0.44, r * 0.12, 0, Math.PI);
      g.stroke();
      // the signature orange on the head
      g.fillStyle = '#ff9f33';
      g.strokeStyle = '#5c3b16';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy - r * 1.04, r * 0.26, 0, 6.28);
      g.fill();
      g.stroke();
      circle(cx - r * 0.08, cy - r * 1.12, r * 0.07, '#ffe3b0');
      g.fillStyle = '#5fbf52';
      g.beginPath();
      g.ellipse(cx + r * 0.09, cy - r * 1.32, r * 0.12, r * 0.06, -0.5, 0, 6.28);
      g.fill();
      // a woven basket in front
      g.fillStyle = '#d9a45a';
      g.strokeStyle = '#9a6b2e';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(x - CAP_W / 2, by - 6);
      g.lineTo(x + CAP_W / 2, by - 6);
      g.lineTo(x + CAP_W / 2 - 8, by + 16);
      g.lineTo(x - CAP_W / 2 + 8, by + 16);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      for (let i = 1; i < 5; i++) {
        const fx = x - CAP_W / 2 + (CAP_W / 5) * i;
        g.moveTo(fx, by - 6);
        g.lineTo(fx, by + 16);
      }
      g.stroke();
    };

    const draw = () => {
      // sky
      const sky = g.createLinearGradient(0, 0, 0, VIEW_H);
      sky.addColorStop(0, '#bfe6f4');
      sky.addColorStop(0.7, '#dff0ee');
      sky.addColorStop(1, '#f6f0d8');
      g.fillStyle = sky;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
      // sun
      const sgl = g.createRadialGradient(VIEW_W - 70, 64, 0, VIEW_W - 70, 64, 90);
      sgl.addColorStop(0, 'rgba(255,240,180,0.85)');
      sgl.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = sgl;
      g.fillRect(VIEW_W - 160, -26, 180, 180);
      circle(VIEW_W - 70, 64, 26, '#fff2b0');
      // clouds
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 260 + frame * 0.35) % (VIEW_W + 160)) - 80;
        const cy = 50 + i * 34;
        g.beginPath();
        g.ellipse(cx, cy, 38, 16, 0, 0, 6.28);
        g.ellipse(cx + 26, cy + 4, 26, 13, 0, 0, 6.28);
        g.ellipse(cx - 24, cy + 5, 22, 12, 0, 0, 6.28);
        g.fill();
      }
      // ground
      g.fillStyle = '#a6dc6a';
      g.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
      g.fillStyle = '#8cca52';
      g.fillRect(0, GROUND, VIEW_W, 6);

      for (const it of items) {
        if (it.kind === 'orange') drawOrange(it.x, it.y, it.spin);
        else if (it.kind === 'gold') drawGold(it.x, it.y, it.spin);
        else if (it.kind === 'heart') drawHeart(it.x, it.y);
        else drawRock(it.x, it.y, it.spin);
      }
      drawCapy(capX);

      // sparkles from catches
      for (const s of sparkles) {
        g.globalAlpha = Math.max(0, s.life / 26);
        circle(s.x, s.y, 2.6, s.gold ? '#ffe79a' : '#fff3d0');
      }
      g.globalAlpha = 1;

      // HUD
      text(`SCORE ${score}`, 150, 24, 12, '#4a3a24');
      text(`BEST ${best}`, VIEW_W - 14, 24, 10, '#7a6a4a', 'right');
      for (let i = 0; i < lives; i++) drawHeart(150 + i * 22, 40);
      if (mult > 1) text(`x${mult}`, 150, 64, 14, '#e0641f');

      // orange-shower banner
      if (flash > 0) {
        g.globalAlpha = Math.min(1, flash / 30);
        text('ORANGE SHOWER!', VIEW_W / 2, 92, 18, '#ff8a2a', 'center');
        g.globalAlpha = 1;
        g.textAlign = 'left';
      }

      if (mode !== 'play') {
        g.fillStyle = 'rgba(40,30,20,0.32)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        const panelW = 420;
        const panelH = 160;
        const px = (VIEW_W - panelW) / 2;
        const py = (VIEW_H - panelH) / 2;
        g.fillStyle = 'rgba(255,250,242,0.96)';
        g.strokeStyle = '#e3b86a';
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(px, py, panelW, panelH, 16);
        g.fill();
        g.stroke();
        if (mode === 'title') {
          text('CAPY CATCH', VIEW_W / 2, py + 46, 22, '#ff8a2a', 'center');
          text('catch oranges  ·  dodge rocks', VIEW_W / 2, py + 80, 9, '#7a6a4a', 'center');
          text('SPACE / TAP TO START', VIEW_W / 2, py + 120, 11, '#3fae4a', 'center');
        } else {
          text('GAME OVER', VIEW_W / 2, py + 44, 20, '#e0641f', 'center');
          text(`SCORE ${score}   BEST ${best}`, VIEW_W / 2, py + 80, 10, '#5a4a2a', 'center');
          text('SPACE / TAP TO RETRY', VIEW_W / 2, py + 120, 11, '#3fae4a', 'center');
        }
        g.textAlign = 'left';
      }
    };

    let raf = 0;
    let acc = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      acc += now - last;
      last = now;
      let guard = 0;
      while (acc >= 1000 / 60 && guard++ < 5) {
        step();
        acc -= 1000 / 60;
      }
      draw();
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('pointerup', pup);
      canvas.removeEventListener('pointerdown', pdown);
      canvas.removeEventListener('pointermove', pmove);
    };
  }, []);

  return (
    <div className="crt-stage crt-stage-light">
      <button type="button" className="back-btn" onClick={() => exitRef.current()}>
        ◀ MENU
      </button>
      <canvas ref={hostRef} className="crt-canvas" />
    </div>
  );
}
