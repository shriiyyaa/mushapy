import { useEffect, useRef } from 'react';
import { chipInit, sfx } from './chip';

/**
 * IRON TANKS: an original top-down base-defense tank battle. Hold the fort:
 * enemy tanks pour in from the top, your shells chew through brick walls,
 * steel stays standing. Lose your paw-banner and the battle is over.
 */

const CELL = 16;
const GRID = 13;
const FIELD = CELL * GRID; // 208
const VIEW_H = 224;
const PAD_Y = 8;

// '#' brick, '@' steel, '.' empty, 'B' base, 'P' player spawn, 'E' enemy spawn
const STAGES = [
  [
    'E....@...@..E',
    '.##.#..#..##.',
    '.##.#..#..##.',
    '.....##......',
    '@#..#..#..#.@',
    '....#..#.....',
    '.##......##..',
    '....#..#.....',
    '@#..####..#.@',
    '.#...##...#..',
    '.#.######.#..',
    '.....#B#....P',
    '.....###.....',
  ],
  [
    'E.....@.....E',
    '.#.#.###.#.#.',
    '.#.#.....#.#.',
    '...##...##...',
    '@..#..@..#..@',
    '...#.....#...',
    '.#...###...#.',
    '...#.....#...',
    '@..##.#.##..@',
    '.#....#....#.',
    '.#.#.###.#.#.',
    'P....#B#.....',
    '.....###.....',
  ],
  [
    'E..@.....@..E',
    '..#.#.#.#.#..',
    '.@..#.#.#..@.',
    '.#.@.....@.#.',
    '...#.@.@.#...',
    '@#..#.#.#..#@',
    '..@.......@..',
    '@#..#.#.#..#@',
    '...#.@.@.#...',
    '.#.@.....@.#.',
    '.@..#@#@#..@.',
    'P...#.B.#...E',
    '....#####....',
  ],
];

interface Props {
  onExit: () => void;
}

type Dir = 0 | 1 | 2 | 3; // up right down left
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export default function IronTanks({ onExit }: Props) {
  const hostRef = useRef<HTMLCanvasElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const canvas = hostRef.current;
    if (!canvas) return;
    const VIEW_W = Math.max(
      256,
      Math.min(512, Math.floor((VIEW_H * window.innerWidth) / window.innerHeight / 2) * 2),
    );
    canvas.width = VIEW_W * 2;
    canvas.height = VIEW_H * 2;
    const OX = Math.floor((VIEW_W - FIELD) / 2);
    const fit = () => {
      const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
      canvas.style.width = `${VIEW_W * scale}px`;
      canvas.style.height = `${VIEW_H * scale}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    const g = canvas.getContext('2d')!;
    g.scale(2, 2);
    g.imageSmoothingEnabled = false;
    chipInit();

    // ---- state ----
    let stageIdx = 0;
    let grid: string[][] = [];
    let baseAlive = true;
    let mode: 'ready' | 'play' | 'over' | 'win' = 'ready';
    let frame = 0;
    let lives = 3;
    let score = 0;
    let enemiesLeft = 0; // to spawn
    let spawnCooldown = 0;
    let playerSpawn = { x: 0, y: 0 };
    const enemySpawns: { x: number; y: number }[] = [];

    type EType = 'grunt' | 'fast' | 'heavy';
    interface Tank {
      x: number; // pixels within field
      y: number;
      dir: Dir;
      enemy: boolean;
      cool: number;
      think: number;
      alive: boolean;
      inv: number;
      etype: EType;
      hp: number;
    }
    const player: Tank = { x: 0, y: 0, dir: 0, enemy: false, cool: 0, think: 0, alive: true, inv: 0, etype: 'grunt', hp: 1 };
    let enemies: Tank[] = [];

    interface Shot {
      x: number; y: number; dir: Dir; enemy: boolean; alive: boolean;
    }
    let shots: Shot[] = [];
    interface Boom { x: number; y: number; t: number }
    let booms: Boom[] = [];

    const loadStage = (idx: number) => {
      stageIdx = idx;
      grid = STAGES[idx].map((r) => r.split(''));
      enemySpawns.length = 0;
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const c = grid[y][x];
          if (c === 'P') {
            playerSpawn = { x: x * CELL, y: y * CELL };
            grid[y][x] = '.';
          } else if (c === 'E') {
            enemySpawns.push({ x: x * CELL, y: y * CELL });
            grid[y][x] = '.';
          }
        }
      }
      baseAlive = true;
      enemies = [];
      shots = [];
      booms = [];
      enemiesLeft = 10 + idx * 4;
      spawnCooldown = 30;
      player.x = playerSpawn.x;
      player.y = playerSpawn.y;
      player.dir = 0;
      player.alive = true;
      player.inv = 90;
    };

    const cellAt = (px: number, py: number): string => {
      const cx = Math.floor(px / CELL);
      const cy = Math.floor(py / CELL);
      if (cx < 0 || cx >= GRID || cy < 0 || cy >= GRID) return '@';
      return grid[cy][cx];
    };
    const blocked = (px: number, py: number): boolean => {
      const c = cellAt(px, py);
      return c === '#' || c === '@' || c === 'B';
    };

    const tankBlocked = (t: Tank, nx: number, ny: number): boolean => {
      const s = CELL - 2;
      if (
        blocked(nx + 1, ny + 1) || blocked(nx + s, ny + 1) ||
        blocked(nx + 1, ny + s) || blocked(nx + s, ny + s)
      ) {
        return true;
      }
      // tank vs tank
      const all = [player, ...enemies];
      for (const o of all) {
        if (o === t || !o.alive) continue;
        if (Math.abs(o.x - nx) < CELL - 2 && Math.abs(o.y - ny) < CELL - 2) return true;
      }
      return false;
    };

    const fire = (t: Tank) => {
      if (t.cool > 0) return;
      t.cool = t.enemy ? (t.etype === 'fast' ? 38 : t.etype === 'heavy' ? 72 : 55) : 22;
      shots.push({
        x: t.x + CELL / 2 + DX[t.dir] * 8,
        y: t.y + CELL / 2 + DY[t.dir] * 8,
        dir: t.dir,
        enemy: t.enemy,
        alive: true,
      });
      if (!t.enemy) sfx.shoot();
    };

    const moveTank = (t: Tank, dir: Dir, speed: number) => {
      t.dir = dir;
      const nx = t.x + DX[dir] * speed;
      const ny = t.y + DY[dir] * speed;
      const cx = Math.max(0, Math.min(FIELD - CELL, nx));
      const cy = Math.max(0, Math.min(FIELD - CELL, ny));
      if (!tankBlocked(t, cx, cy)) {
        t.x = cx;
        t.y = cy;
        return true;
      }
      return false;
    };

    // ---- input ----
    const keys = new Set<string>();
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        exitRef.current();
        return;
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'z'].includes(k)) {
        e.preventDefault();
      }
      keys.add(k);
      chipInit();
      if (mode !== 'play' && (k === ' ' || k === 'enter')) {
        if (mode === 'over' || mode === 'win') {
          lives = 3;
          score = 0;
          loadStage(0);
        } else {
          loadStage(stageIdx);
        }
        mode = 'play';
      }
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    // touch: left 55% of the screen is a virtual d-pad (direction from the
    // zone centre), the right side fires. Tapping a title screen starts.
    let touchDir = -1;
    let touchFire = false;
    const readTouch = (e: TouchEvent) => {
      touchDir = -1;
      touchFire = false;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.clientX / window.innerWidth > 0.55) {
          touchFire = true;
          continue;
        }
        const dx = t.clientX - window.innerWidth * 0.275;
        const dy = t.clientY - window.innerHeight * 0.5;
        if (Math.abs(dx) > Math.abs(dy)) touchDir = dx > 0 ? 1 : 3;
        else touchDir = dy > 0 ? 2 : 0;
      }
    };
    const tstart = (e: TouchEvent) => {
      e.preventDefault();
      chipInit();
      if (mode !== 'play') {
        if (mode === 'over' || mode === 'win') {
          lives = 3;
          score = 0;
          loadStage(0);
        } else {
          loadStage(stageIdx);
        }
        mode = 'play';
        return;
      }
      readTouch(e);
    };
    const tmove = (e: TouchEvent) => {
      e.preventDefault();
      if (mode === 'play') readTouch(e);
    };
    const tendh = (e: TouchEvent) => {
      e.preventDefault();
      readTouch(e);
    };
    canvas.addEventListener('touchstart', tstart, { passive: false });
    canvas.addEventListener('touchmove', tmove, { passive: false });
    canvas.addEventListener('touchend', tendh, { passive: false });

    loadStage(0);

    // ---- step ----
    const step = () => {
      frame++;
      if (mode !== 'play') return;

      // player
      if (player.alive) {
        if (player.inv > 0) player.inv--;
        if (player.cool > 0) player.cool--;
        let mv = -1;
        if (keys.has('arrowup') || keys.has('w')) mv = 0;
        else if (keys.has('arrowright') || keys.has('d')) mv = 1;
        else if (keys.has('arrowdown') || keys.has('s')) mv = 2;
        else if (keys.has('arrowleft') || keys.has('a')) mv = 3;
        if (mv < 0) mv = touchDir;
        if (mv >= 0) moveTank(player, mv as Dir, 1.3);
        if (keys.has(' ') || keys.has('z') || touchFire) fire(player);
      }

      // spawn enemies, keep up to 4 on the field
      if (spawnCooldown > 0) spawnCooldown--;
      if (enemiesLeft > 0 && spawnCooldown === 0 && enemies.filter((e) => e.alive).length < 4) {
        const sp = enemySpawns[(Math.random() * enemySpawns.length) | 0];
        // mix in nimble scouts and armoured heavies, more of them later on
        const r = Math.random();
        const heavyChance = 0.18 + stageIdx * 0.06;
        const etype: EType = r < 0.28 ? 'fast' : r < 0.28 + heavyChance ? 'heavy' : 'grunt';
        enemies.push({
          x: sp.x, y: sp.y, dir: 2, enemy: true,
          cool: 40, think: 0, alive: true, inv: 0,
          etype, hp: etype === 'heavy' ? 2 : 1,
        });
        enemiesLeft--;
        spawnCooldown = 140;
      }

      // enemy AI: wander with a taste for heading down toward the base
      for (const e of enemies) {
        if (!e.alive) continue;
        if (e.cool > 0) e.cool--;
        if (e.inv > 0) e.inv--;
        e.think--;
        const espeed = e.etype === 'fast' ? 1.05 : e.etype === 'heavy' ? 0.46 : 0.7;
        const moved = moveTank(e, e.dir, espeed);
        if (e.think <= 0 || !moved) {
          const r = Math.random();
          e.dir = (r < 0.4 ? 2 : ((Math.random() * 4) | 0)) as Dir;
          e.think = 40 + Math.random() * 80;
        }
        if (Math.random() < 0.012) fire(e);
        // shoot if roughly aligned with the player or base
        if (player.alive && Math.abs(e.x - player.x) < 6 && e.y < player.y) {
          e.dir = 2;
          fire(e);
        }
      }

      // shots
      for (const s of shots) {
        if (!s.alive) continue;
        s.x += DX[s.dir] * 3.4;
        s.y += DY[s.dir] * 3.4;
        if (s.x < 0 || s.x > FIELD || s.y < 0 || s.y > FIELD) {
          s.alive = false;
          continue;
        }
        const cx = Math.floor(s.x / CELL);
        const cy = Math.floor(s.y / CELL);
        const c = cellAt(s.x, s.y);
        if (c === '#') {
          grid[cy][cx] = '.';
          s.alive = false;
          booms.push({ x: s.x, y: s.y, t: 10 });
          sfx.bump();
          continue;
        }
        if (c === '@') {
          s.alive = false;
          continue;
        }
        if (c === 'B') {
          s.alive = false;
          baseAlive = false;
          booms.push({ x: s.x, y: s.y, t: 30 });
          sfx.boom();
          mode = 'over';
          continue;
        }
        // tank hits
        if (s.enemy) {
          if (
            player.alive && player.inv === 0 &&
            s.x > player.x && s.x < player.x + CELL &&
            s.y > player.y && s.y < player.y + CELL
          ) {
            s.alive = false;
            booms.push({ x: s.x, y: s.y, t: 20 });
            sfx.boom();
            lives--;
            if (lives <= 0) {
              mode = 'over';
            } else {
              player.x = playerSpawn.x;
              player.y = playerSpawn.y;
              player.dir = 0;
              player.inv = 120;
            }
          }
        } else {
          for (const e of enemies) {
            if (!e.alive) continue;
            if (s.x > e.x && s.x < e.x + CELL && s.y > e.y && s.y < e.y + CELL) {
              s.alive = false;
              e.hp--;
              if (e.hp <= 0) {
                e.alive = false;
                score += e.etype === 'heavy' ? 300 : e.etype === 'fast' ? 250 : 200;
                booms.push({ x: s.x, y: s.y, t: 16 });
                sfx.boom();
              } else {
                // armour holds: a spark, but the heavy keeps rolling
                booms.push({ x: s.x, y: s.y, t: 8 });
                e.inv = 6;
                sfx.bump();
              }
              break;
            }
          }
        }
      }
      shots = shots.filter((s) => s.alive);
      for (const b of booms) b.t--;
      booms = booms.filter((b) => b.t > 0);

      // stage clear
      if (enemiesLeft === 0 && enemies.every((e) => !e.alive)) {
        score += 1000;
        if (stageIdx + 1 < STAGES.length) {
          loadStage(stageIdx + 1);
          sfx.clear();
        } else {
          mode = 'win';
          sfx.clear();
        }
      }
    };

    // ---- render ----
    const text = (s: string, x: number, y: number, color = '#fff') => {
      g.fillStyle = color;
      g.font = '8px "Press Start 2P", monospace';
      g.textBaseline = 'top';
      g.fillText(s, x, y);
    };

    const drawTank = (t: Tank) => {
      if (!t.alive) return;
      if (t.inv > 0 && frame % 8 < 4) return;
      const x = OX + Math.round(t.x);
      const y = PAD_Y + Math.round(t.y);
      // scouts run orange, heavies are armoured steel, grunts stay red
      const body = !t.enemy ? '#8ef0af' : t.etype === 'fast' ? '#f0a13c' : t.etype === 'heavy' ? '#b9c2cf' : '#c05050';
      const dark = !t.enemy ? '#3f9c63' : t.etype === 'fast' ? '#b9560f' : t.etype === 'heavy' ? '#6b7280' : '#7c2828';
      // treads
      g.fillStyle = dark;
      if (t.dir === 0 || t.dir === 2) {
        g.fillRect(x + 1, y + 1, 3, 12);
        g.fillRect(x + 10, y + 1, 3, 12);
      } else {
        g.fillRect(x + 1, y + 1, 12, 3);
        g.fillRect(x + 1, y + 10, 12, 3);
      }
      // hull
      g.fillStyle = body;
      g.fillRect(x + 4, y + 4, 6, 6);
      // barrel
      g.fillStyle = body;
      g.fillRect(x + 6 + DX[t.dir] * 5, y + 6 + DY[t.dir] * 5, 2, 2);
      g.fillRect(x + 6 + DX[t.dir] * 3, y + 6 + DY[t.dir] * 3, 2, 2);
    };

    const render = () => {
      g.fillStyle = '#101018';
      g.fillRect(0, 0, VIEW_W, VIEW_H);
      // field
      g.fillStyle = '#000';
      g.fillRect(OX, PAD_Y, FIELD, FIELD);

      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const c = grid[y][x];
          const px = OX + x * CELL;
          const py = PAD_Y + y * CELL;
          if (c === '#') {
            g.fillStyle = '#b3541e';
            g.fillRect(px, py, CELL, CELL);
            g.fillStyle = '#7c3413';
            g.fillRect(px, py + 7, CELL, 2);
            g.fillRect(px + 7, py, 2, 7);
            g.fillRect(px + 3, py + 9, 2, 7);
          } else if (c === '@') {
            g.fillStyle = '#9aa3ad';
            g.fillRect(px, py, CELL, CELL);
            g.fillStyle = '#dfe6ec';
            g.fillRect(px + 3, py + 3, 10, 10);
          } else if (c === 'B') {
            g.fillStyle = baseAlive ? '#ffd34e' : '#444';
            g.fillRect(px + 2, py + 2, 12, 12);
            g.fillStyle = baseAlive ? '#b3541e' : '#222';
            // paw mark
            g.fillRect(px + 5, py + 5, 2, 2);
            g.fillRect(px + 9, py + 5, 2, 2);
            g.fillRect(px + 6, py + 8, 4, 4);
          }
        }
      }

      drawTank(player);
      for (const e of enemies) drawTank(e);

      g.fillStyle = '#fff';
      for (const s of shots) {
        g.fillRect(OX + Math.round(s.x) - 1, PAD_Y + Math.round(s.y) - 1, 3, 3);
      }
      for (const b of booms) {
        g.fillStyle = b.t % 4 < 2 ? '#ffd34e' : '#ff7a3c';
        const r = 10 - b.t / 2;
        g.fillRect(OX + b.x - r / 2, PAD_Y + b.y - r / 2, r, r);
      }

      // side HUD
      const hx = OX + FIELD + 10;
      text('IRON', hx, 16, '#8ef0af');
      text('TANKS', hx, 28, '#8ef0af');
      text(`ST ${stageIdx + 1}`, hx, 56);
      text(`EN ${enemiesLeft + enemies.filter((e) => e.alive).length}`, hx, 72, '#c05050');
      text(`LV ${Math.max(0, lives)}`, hx, 88);
      text(`${String(score).padStart(6, '0')}`, hx, 104, '#ffd34e');
      if (OX > 80) {
        text('ARROWS', 8, 16, '#9aa3ad');
        text('MOVE', 8, 28, '#9aa3ad');
        text('SPACE', 8, 48, '#9aa3ad');
        text('FIRE', 8, 60, '#9aa3ad');
        text('ESC', 8, 80, '#9aa3ad');
        text('MENU', 8, 92, '#9aa3ad');
      }

      if (mode === 'ready') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        text('IRON TANKS', VIEW_W / 2 - 44, 88, '#8ef0af');
        text('DEFEND THE PAW BANNER', VIEW_W / 2 - 86, 112);
        if (frame % 60 < 40) text('PRESS SPACE', VIEW_W / 2 - 44, 140, '#ffd34e');
      } else if (mode === 'over') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        text('GAME OVER', VIEW_W / 2 - 40, 96, '#ff6b6b');
        text(`SCORE ${score}`, VIEW_W / 2 - 38, 118, '#ffd34e');
        if (frame % 60 < 40) text('SPACE TO RETRY', VIEW_W / 2 - 56, 144, '#8ef0af');
      } else if (mode === 'win') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        text('THE FORT STANDS!', VIEW_W / 2 - 64, 96, '#ffd34e');
        text(`SCORE ${score}`, VIEW_W / 2 - 38, 118);
        if (frame % 60 < 40) text('SPACE TO REPLAY', VIEW_W / 2 - 60, 144, '#8ef0af');
      }
    };

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const FIXED = 1000 / 60;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      acc += Math.min(now - last, 100);
      last = now;
      let n = 0;
      while (acc >= FIXED && n < 4) {
        step();
        acc -= FIXED;
        n++;
      }
      if (n === 4) acc = 0;
      render();
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      canvas.removeEventListener('touchstart', tstart);
      canvas.removeEventListener('touchmove', tmove);
      canvas.removeEventListener('touchend', tendh);
    };
  }, []);

  return (
    <div className="crt-stage">
      <button type="button" className="back-btn" onClick={() => exitRef.current()}>
        ◀ MENU
      </button>
      <canvas ref={hostRef} className="crt-canvas" />
      <div className="crt-scanlines" aria-hidden="true" />
    </div>
  );
}
