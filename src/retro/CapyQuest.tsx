import { useEffect, useRef } from 'react';
import { chipInit, sfx, startMusic, stopMusic } from './chip';
import { BONUS_ROOM, LEVELS, ROWS, type LevelData } from './levels';
import {
  bakeSprites,
  T_BONUS,
  T_BRICK,
  T_EMPTY,
  T_SPIKE,
  T_USED,
  TILE,
} from './sprites';

/**
 * CAPY QUEST: an original side-scrolling platformer with the classic
 * run-right, stomp-critters, grow-with-mushrooms, reach-the-flag rhythm.
 * Fixed 60 Hz simulation; pixel-art tiles stay crisp while the capybara and
 * critters are drawn as smooth vectors, rendered at full display resolution.
 */

const VIEW_H = 224;
const GRAV = 0.38;
const MAX_FALL = 7;
const WALK = 1.5;
const ACCEL = 0.12;
const FRICTION = 0.12;
const JUMP = -7.1;

interface Props {
  onExit: () => void;
}

export default function CapyQuest({ onExit }: Props) {
  const hostRef = useRef<HTMLCanvasElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const canvas = hostRef.current;
    if (!canvas) return;
    // widescreen logical resolution; the world is drawn in these VIEW units
    const VIEW_W = Math.max(
      256,
      Math.min(512, Math.floor((VIEW_H * window.innerWidth) / window.innerHeight / 2) * 2),
    );
    // Render at true display resolution so smooth (vector) characters stay
    // crisp, while pixel-art tiles stay sharp via nearest-neighbour blits.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const g = canvas.getContext('2d')!;
    canvas.style.imageRendering = 'auto';
    const fit = () => {
      const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
      const cssW = Math.round(VIEW_W * scale);
      const cssH = Math.round(VIEW_H * scale);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      // map VIEW logical units onto the high-res backing store
      g.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
      g.imageSmoothingEnabled = false; // crisp pixel tiles; arcs are still AA
    };
    fit();
    window.addEventListener('resize', fit);
    const sprites = bakeSprites();
    chipInit();
    startMusic();

    // ---- state ------------------------------------------------------------
    let levelIdx = 0;
    let level: LevelData = LEVELS[0];
    let tiles: Uint8Array = Uint8Array.from(level.tiles);
    let score = 0;
    let coins = 0;
    let lives = 3;
    let mode: 'play' | 'dying' | 'clear' | 'over' | 'win' = 'play';
    let modeT = 0;
    let frame = 0;

    const player = {
      x: 32, y: 100, vx: 0, vy: 0,
      w: 12, h: 12,
      big: false, inv: 0, onGround: false, face: 1, anim: 0,
    };

    interface Ent {
      type: 'snaffle' | 'shroom' | 'coinpop';
      x: number; y: number; vx: number; vy: number;
      alive: boolean; t: number; active: boolean;
    }
    let ents: Ent[] = [];
    interface Part { x: number; y: number; vx: number; vy: number; t: number; c: string }
    let parts: Part[] = [];
    let coinSet: Set<number> = new Set();
    let camX = 0;
    let brickCoins = new Map<number, number>();
    let hidden = new Map<number, 'coin' | 'shroom'>();
    let bumps: { idx: number; t: number }[] = [];
    // secret pipe travel
    let inVault = false;
    let saved: {
      level: LevelData;
      tiles: Uint8Array;
      coinSet: Set<number>;
      ents: Ent[];
      brickCoins: Map<number, number>;
      hidden: Map<number, 'coin' | 'shroom'>;
      returnX: number;
      camX: number;
    } | null = null;

    const enterArea = (data: LevelData) => {
      level = data;
      tiles = Uint8Array.from(data.tiles);
      ents = data.enemies.map((e) => ({
        type: 'snaffle' as const,
        x: e.x * TILE, y: e.y * TILE + 4, vx: -0.45, vy: 0,
        alive: true, t: 0, active: false,
      }));
      coinSet = new Set(data.coins.map((c) => c.y * data.cols + c.x));
      brickCoins = new Map(data.brickCoins);
      hidden = new Map(data.hidden);
      bumps = [];
      parts = [];
      camX = 0;
    };

    const loadLevel = (idx: number) => {
      levelIdx = idx;
      inVault = false;
      saved = null;
      enterArea(LEVELS[idx]);
      player.x = 32;
      player.y = 160;
      player.vx = 0;
      player.vy = 0;
      player.onGround = false;
      mode = 'play';
      modeT = 0;
    };
    loadLevel(0);

    const enterVault = (returnX: number) => {
      saved = {
        level, tiles, coinSet, ents, brickCoins, hidden,
        returnX, camX,
      };
      inVault = true;
      enterArea(BONUS_ROOM);
      player.x = 28;
      player.y = 40;
      player.vx = 0;
      player.vy = 0;
      sfx.pipe();
    };

    const exitVault = () => {
      if (!saved) return;
      level = saved.level;
      tiles = saved.tiles;
      coinSet = saved.coinSet;
      ents = saved.ents;
      brickCoins = saved.brickCoins;
      hidden = saved.hidden;
      camX = saved.camX;
      player.x = saved.returnX * TILE;
      player.y = 60;
      player.vx = 0;
      player.vy = 0;
      inVault = false;
      saved = null;
      sfx.pipe();
    };

    // ---- input ------------------------------------------------------------
    const keys = new Set<string>();
    let jumpHeld = false;
    let jumpBuffer = 0;
    let coyote = 0;
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        stopMusic();
        exitRef.current();
        return;
      }
      if (['arrowleft', 'arrowright', 'arrowdown', 'a', 'd', 's', ' ', 'arrowup', 'w', 'z'].includes(k)) {
        e.preventDefault();
      }
      keys.add(k);
      if ([' ', 'arrowup', 'w', 'z'].includes(k)) {
        if (!jumpHeld) jumpBuffer = 6;
        jumpHeld = true;
      }
      chipInit();
    };
    const ku = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys.delete(k);
      if ([' ', 'arrowup', 'w', 'z'].includes(k)) jumpHeld = false;
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    // touch zones: left third = left, mid third = right, anywhere right = jump
    const touch = { left: false, right: false };
    const handleTouch = (e: TouchEvent, down: boolean) => {
      e.preventDefault();
      touch.left = false;
      touch.right = false;
      let jump = false;
      for (let i = 0; i < e.touches.length; i++) {
        const tx = e.touches[i].clientX / window.innerWidth;
        if (tx < 0.25) touch.left = true;
        else if (tx < 0.5) touch.right = true;
        else jump = true;
      }
      if (down && jump) {
        if (!jumpHeld) jumpBuffer = 6;
        jumpHeld = true;
      }
      if (!jump) jumpHeld = false;
      chipInit();
    };
    const ts = (e: TouchEvent) => handleTouch(e, true);
    const te = (e: TouchEvent) => handleTouch(e, false);
    canvas.addEventListener('touchstart', ts, { passive: false });
    canvas.addEventListener('touchmove', ts, { passive: false });
    canvas.addEventListener('touchend', te, { passive: false });

    // ---- collision --------------------------------------------------------
    const tileAt = (px: number, py: number): number => {
      const tx = Math.floor(px / TILE);
      const ty = Math.floor(py / TILE);
      if (tx < 0 || tx >= level.cols || ty < 0 || ty >= ROWS) return T_EMPTY;
      return tiles[ty * level.cols + tx];
    };
    const solid = (t: number) => t >= 1 && t <= 8;

    const bumpBlock = (tx: number, ty: number) => {
      const idx = ty * level.cols + tx;
      const t = tiles[idx];
      // multi-coin bricks pay out, then harden to stone
      const stash = brickCoins.get(idx);
      if (t === T_BRICK && stash !== undefined && stash > 0) {
        brickCoins.set(idx, stash - 1);
        if (stash - 1 === 0) tiles[idx] = T_USED;
        bumps.push({ idx, t: 12 });
        ents.push({
          type: 'coinpop', x: tx * TILE, y: (ty - 1) * TILE,
          vx: 0, vy: -3, alive: true, t: 0, active: true,
        });
        coins++;
        score += 200;
        sfx.coin();
        return;
      }
      if (t === T_BONUS) {
        tiles[idx] = T_USED;
        bumps.push({ idx, t: 12 });
        const what = level.bonus.get(idx) ?? 'coin';
        if (what === 'shroom') {
          ents.push({
            type: 'shroom', x: tx * TILE, y: (ty - 1) * TILE,
            vx: 0.6, vy: 0, alive: true, t: 0, active: true,
          });
          sfx.power();
        } else {
          ents.push({
            type: 'coinpop', x: tx * TILE, y: (ty - 1) * TILE,
            vx: 0, vy: -3, alive: true, t: 0, active: true,
          });
          coins++;
          score += 200;
          sfx.coin();
        }
      } else if (t === T_BRICK) {
        if (player.big) {
          tiles[idx] = T_EMPTY;
          score += 50;
          sfx.break();
          for (let i = 0; i < 6; i++) {
            parts.push({
              x: tx * TILE + 8, y: ty * TILE + 8,
              vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2,
              t: 40, c: '#c0622e',
            });
          }
        } else {
          bumps.push({ idx, t: 12 });
          sfx.bump();
        }
      }
    };

    const die = () => {
      if (mode !== 'play') return;
      mode = 'dying';
      modeT = 0;
      player.vy = -6;
      stopMusic();
      sfx.die();
    };

    const hurt = () => {
      if (player.inv > 0) return;
      if (player.big) {
        player.big = false;
        player.h = 12;
        player.inv = 90;
        sfx.hurt();
      } else {
        die();
      }
    };

    // ---- step -------------------------------------------------------------
    const step = () => {
      frame++;
      if (player.inv > 0) player.inv--;

      if (mode === 'dying') {
        modeT++;
        player.vy += GRAV;
        player.y += player.vy;
        if (modeT > 110) {
          lives--;
          if (lives <= 0) {
            mode = 'over';
            modeT = 0;
          } else {
            loadLevel(levelIdx);
            startMusic();
          }
        }
        return;
      }
      if (mode === 'clear') {
        modeT++;
        // walk to the fort
        if (player.x < (level.goalX + 3) * TILE) {
          player.vx = 1;
          player.x += player.vx;
          if (!solid(tileAt(player.x + 6, player.y + player.h + 1))) player.y += 2;
        }
        if (modeT > 150) {
          if (levelIdx + 1 < LEVELS.length) {
            loadLevel(levelIdx + 1);
            startMusic();
          } else {
            mode = 'win';
            modeT = 0;
          }
        }
        return;
      }
      if (mode === 'over' || mode === 'win') {
        modeT++;
        if (modeT > 240) {
          stopMusic();
          exitRef.current();
        }
        return;
      }

      // ---- player ----
      const left = keys.has('arrowleft') || keys.has('a') || touch.left;
      const right = keys.has('arrowright') || keys.has('d') || touch.right;
      const target = (right ? WALK : 0) - (left ? WALK : 0);
      if (target !== 0) {
        player.vx += Math.sign(target - player.vx) * ACCEL;
        player.face = target > 0 ? 1 : -1;
        player.anim += Math.abs(player.vx) * 0.35;
      } else {
        if (Math.abs(player.vx) <= FRICTION) player.vx = 0;
        else player.vx -= Math.sign(player.vx) * FRICTION;
      }
      player.vx = Math.max(-WALK, Math.min(WALK, player.vx));

      // coyote time: a forgiving grace window after stepping off a ledge
      if (player.onGround) coyote = 7;
      else if (coyote > 0) coyote--;
      if (jumpBuffer > 0) {
        jumpBuffer--;
        if (player.onGround || coyote > 0) {
          player.vy = JUMP;
          player.onGround = false;
          coyote = 0;
          jumpBuffer = 0;
          sfx.jump();
        }
      }
      player.vy += jumpHeld && player.vy < 0 ? GRAV * 0.55 : GRAV;
      player.vy = Math.min(player.vy, MAX_FALL);

      // horizontal sweep
      player.x += player.vx;
      if (player.x < camX - 8) player.x = camX - 8;
      const ph = player.h;
      if (player.vx > 0) {
        if (
          solid(tileAt(player.x + player.w, player.y + 2)) ||
          solid(tileAt(player.x + player.w, player.y + ph - 2))
        ) {
          player.x = Math.floor((player.x + player.w) / TILE) * TILE - player.w - 0.01;
          player.vx = 0;
        }
      } else if (player.vx < 0) {
        if (solid(tileAt(player.x, player.y + 2)) || solid(tileAt(player.x, player.y + ph - 2))) {
          player.x = (Math.floor(player.x / TILE) + 1) * TILE + 0.01;
          player.vx = 0;
        }
      }

      // vertical sweep
      player.y += player.vy;
      player.onGround = false;
      if (player.vy >= 0) {
        if (
          solid(tileAt(player.x + 2, player.y + ph)) ||
          solid(tileAt(player.x + player.w - 2, player.y + ph))
        ) {
          player.y = Math.floor((player.y + ph) / TILE) * TILE - ph - 0.01;
          player.vy = 0;
          player.onGround = true;
        }
      } else {
        const headL = tileAt(player.x + 2, player.y);
        const headR = tileAt(player.x + player.w - 2, player.y);
        if (solid(headL) || solid(headR)) {
          const bx = solid(headL)
            ? Math.floor((player.x + 2) / TILE)
            : Math.floor((player.x + player.w - 2) / TILE);
          const by = Math.floor(player.y / TILE);
          player.y = (by + 1) * TILE + 0.01;
          player.vy = 0;
          bumpBlock(bx, by);
        } else {
          // invisible blocks reveal themselves to a hopeful head-bump
          const hx = Math.floor((player.x + player.w / 2) / TILE);
          const hy = Math.floor(player.y / TILE);
          const hIdx = hy * level.cols + hx;
          const secret = hidden.get(hIdx);
          if (secret !== undefined) {
            hidden.delete(hIdx);
            tiles[hIdx] = T_USED;
            bumps.push({ idx: hIdx, t: 12 });
            player.y = (hy + 1) * TILE + 0.01;
            player.vy = 0;
            if (secret === 'shroom') {
              ents.push({
                type: 'shroom', x: hx * TILE, y: (hy - 1) * TILE,
                vx: 0.6, vy: 0, alive: true, t: 0, active: true,
              });
              sfx.power();
            } else {
              ents.push({
                type: 'coinpop', x: hx * TILE, y: (hy - 1) * TILE,
                vx: 0, vy: -3, alive: true, t: 0, active: true,
              });
              coins++;
              score += 200;
              sfx.coin();
            }
          }
        }
      }

      // coins: collect every coin tile the capy's body overlaps, not just the
      // tile under its center. A single-point check misses coins resting on a
      // narrow block when the capy's center lands a pixel outside their tile.
      const c0x = Math.floor((player.x + 1) / TILE);
      const c1x = Math.floor((player.x + player.w - 1) / TILE);
      const c0y = Math.floor((player.y + 1) / TILE);
      const c1y = Math.floor((player.y + ph - 1) / TILE);
      for (let cy = c0y; cy <= c1y; cy++) {
        for (let cx = c0x; cx <= c1x; cx++) {
          const cIdx = cy * level.cols + cx;
          if (coinSet.has(cIdx)) {
            coinSet.delete(cIdx);
            coins++;
            score += 100;
            sfx.coin();
          }
        }
      }

      // flag
      const fx = Math.floor((player.x + player.w / 2) / TILE);
      if (fx === level.goalX && mode === 'play') {
        mode = 'clear';
        modeT = 0;
        score += 1000;
        stopMusic();
        sfx.clear();
      }

      // secret pipes: stand on top, press down, drop into the vault
      const down = keys.has('arrowdown') || keys.has('s');
      if (down && player.onGround) {
        const footCol = Math.floor((player.x + player.w / 2) / TILE);
        const under = tileAt(player.x + player.w / 2, player.y + ph + 3);
        if (under === 5 || under === 6) {
          if (inVault) {
            exitVault();
          } else {
            const ret = level.secretPipes.get(footCol);
            if (ret !== undefined) enterVault(ret);
          }
        }
      }

      // spikes: a hurdle you must jump over (touching the teeth hurts)
      const sb = player.y + ph;
      if (
        tileAt(player.x + player.w / 2, sb - 3) === T_SPIKE ||
        tileAt(player.x + 3, sb - 3) === T_SPIKE ||
        tileAt(player.x + player.w - 3, sb - 3) === T_SPIKE
      ) {
        hurt();
      }

      // pit
      if (player.y > ROWS * TILE + 8) die();

      // ---- entities ----
      for (const e of ents) {
        if (!e.alive) continue;
        if (!e.active) {
          if (e.x - camX < VIEW_W + 24) e.active = true;
          else continue;
        }
        e.t++;
        if (e.type === 'coinpop') {
          e.y += e.vy;
          e.vy += 0.25;
          if (e.t > 24) e.alive = false;
          continue;
        }
        e.vy = Math.min(e.vy + GRAV, MAX_FALL);
        e.x += e.vx;
        const dir = Math.sign(e.vx);
        if (
          solid(tileAt(e.x + (dir > 0 ? 13 : 1), e.y + 6)) ||
          e.x < 0
        ) {
          e.vx = -e.vx;
          e.x += e.vx * 2;
        }
        e.y += e.vy;
        if (e.vy >= 0 && (solid(tileAt(e.x + 3, e.y + 12)) || solid(tileAt(e.x + 11, e.y + 12)))) {
          e.y = Math.floor((e.y + 12) / TILE) * TILE - 12 - 0.01;
          e.vy = 0;
        }
        if (e.y > ROWS * TILE + 20) e.alive = false;

        // player interaction
        const overlap =
          player.x < e.x + 13 &&
          player.x + player.w > e.x + 1 &&
          player.y < e.y + 12 &&
          player.y + ph > e.y + 2;
        if (!overlap) continue;
        if (e.type === 'shroom') {
          e.alive = false;
          score += 500;
          if (!player.big) {
            player.big = true;
            player.h = 22;
            player.y -= 10;
            sfx.grow();
          } else {
            sfx.coin();
          }
        } else if (e.type === 'snaffle') {
          if (player.vy > 0.5 && player.y + ph < e.y + 9) {
            e.alive = false;
            e.t = 0;
            e.type = 'snaffle';
            // squash leaves a flat sprite briefly via parts
            parts.push({ x: e.x + 7, y: e.y + 8, vx: 0, vy: 0, t: 30, c: 'flat' });
            score += 150;
            player.vy = -4.5;
            sfx.stomp();
          } else {
            hurt();
          }
        }
      }
      ents = ents.filter((e) => e.alive);

      for (const p of parts) {
        p.t--;
        if (p.c !== 'flat') {
          p.vy += 0.2;
          p.x += p.vx;
          p.y += p.vy;
        }
      }
      parts = parts.filter((p) => p.t > 0);

      // camera
      const targetCam = player.x - 100;
      camX += (targetCam - camX) * 0.15;
      camX = Math.max(0, Math.min(level.cols * TILE - VIEW_W, camX));
    };

    // ---- render -------------------------------------------------------------
    const text = (s: string, x: number, y: number, color = '#fff') => {
      g.fillStyle = color;
      g.font = '8px "Press Start 2P", monospace';
      g.textBaseline = 'top';
      g.fillText(s, x, y);
    };

    // ---- smooth (non-pixelated) character drawing ------------------------
    const ellipse = (cx: number, cy: number, rx: number, ry: number) => {
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    };
    const circle = (cx: number, cy: number, r: number) => {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    };
    // kawaii-sticker style: thick dark outline around each filled shape
    const LINE = '#5c3b16';
    const blobE = (cx: number, cy: number, rx: number, ry: number, fill: string) => {
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 0.9;
      g.strokeStyle = LINE;
      g.stroke();
    };
    const blobC = (cx: number, cy: number, r: number, fill: string) => {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 0.9;
      g.strokeStyle = LINE;
      g.stroke();
    };

    /** a little hat that rides on the capy's head: an orange or a duckling */
    const drawHat = (kind: 'orange' | 'duck') => {
      if (kind === 'orange') {
        blobC(9, 0.2, 2.8, '#ff9f33');
        g.fillStyle = '#e0681a';
        g.beginPath();
        g.arc(9, 0.5, 2.4, 0.12 * Math.PI, 0.88 * Math.PI);
        g.fill();
        g.fillStyle = '#ffe3b0';
        circle(8, -0.7, 0.7);
        g.fillStyle = '#3a8f34';
        g.beginPath();
        g.ellipse(10.4, -2.1, 1.0, 0.5, -0.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#5fbf52';
        g.beginPath();
        g.ellipse(10.0, -2.4, 1.4, 0.7, -0.5, 0, Math.PI * 2);
        g.fill();
        return;
      }
      // duckling
      blobE(8.6, 0.7, 3, 2.1, '#ffd64a');
      g.fillStyle = '#f2c33d';
      g.beginPath();
      g.ellipse(7.4, 1.0, 1.4, 1.0, 0.35, 0, Math.PI * 2);
      g.fill();
      blobC(10.6, -1.5, 1.9, '#ffd64a');
      g.beginPath();
      g.moveTo(12.0, -1.9);
      g.lineTo(13.9, -1.4);
      g.lineTo(12.0, -0.8);
      g.closePath();
      g.fillStyle = '#f3922b';
      g.fill();
      g.lineWidth = 0.7;
      g.strokeStyle = LINE;
      g.stroke();
      g.fillStyle = LINE;
      circle(10.9, -1.8, 0.45);
    };

    /** chunky front-facing kawaii capybara in an 18x12 local box */
    const drawCapy = (anim: number, jumping: boolean, hat: 'orange' | 'duck') => {
      const FUR = '#b5824a';
      const tuck = jumping ? 1.1 : Math.abs(Math.sin(anim * 3)) * 0.7;
      // feet (behind body)
      blobE(6, 11 - tuck, 1.7, 1.4, FUR);
      blobE(12, 11 - tuck, 1.7, 1.4, FUR);
      // ears (behind body)
      blobC(3.7, 2.6, 2.1, FUR);
      blobC(14.3, 2.6, 2.1, FUR);
      // body
      blobE(9, 6.6, 8.3, 5.4, FUR);
      // inner ears
      g.fillStyle = '#8a5a2a';
      circle(4.0, 2.2, 1.0);
      circle(14.0, 2.2, 1.0);
      // muzzle patch
      g.fillStyle = '#c89a5e';
      ellipse(9, 8.1, 3.4, 2.7);
      // eyes + shine
      g.fillStyle = '#241612';
      circle(5.9, 6.0, 1.3);
      circle(12.1, 6.0, 1.3);
      g.fillStyle = '#ffffff';
      circle(6.3, 5.6, 0.45);
      circle(12.5, 5.6, 0.45);
      // nose + smile
      g.fillStyle = LINE;
      ellipse(9, 7.4, 1.1, 0.8);
      g.strokeStyle = LINE;
      g.lineWidth = 0.7;
      g.beginPath();
      g.arc(8.2, 8.2, 0.85, 0, Math.PI);
      g.arc(9.8, 8.2, 0.85, 0, Math.PI);
      g.stroke();
      // blush
      g.fillStyle = 'rgba(232,146,125,0.8)';
      ellipse(4.5, 7.7, 1.7, 1.1);
      ellipse(13.5, 7.7, 1.7, 1.1);
      // headwear
      drawHat(hat);
    };

    /** round grumpy "snaffle" critter, drawn in a 14x12 box at (x,y) */
    const drawSnaffle = (x: number, y: number, f: number) => {
      g.save();
      g.translate(x, y);
      const shuffle = Math.floor(f / 10) % 2 ? 1.2 : -1.2;
      g.fillStyle = '#3c2b52';
      ellipse(4 + shuffle, 11, 1.7, 1.2);
      ellipse(10 - shuffle, 11, 1.7, 1.2);
      g.fillStyle = '#9b59d0';
      circle(7, 6, 6);
      g.fillStyle = '#6a3a96';
      g.beginPath();
      g.arc(7, 6.6, 5.4, 0.1 * Math.PI, 0.9 * Math.PI);
      g.fill();
      g.fillStyle = '#ffffff';
      circle(4.7, 5, 2);
      circle(9.3, 5, 2);
      g.fillStyle = '#1d1326';
      circle(5.3, 5.4, 0.95);
      circle(8.7, 5.4, 0.95);
      g.strokeStyle = '#1d1326';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(2.6, 3.0);
      g.lineTo(6.0, 4.4);
      g.moveTo(11.4, 3.0);
      g.lineTo(8.0, 4.4);
      g.stroke();
      g.restore();
    };

    const render = () => {
      // sky (the secret vault is an underground cavern)
      if (inVault) {
        g.fillStyle = '#101024';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
        grad.addColorStop(0, '#63a7ff');
        grad.addColorStop(1, '#9fd4ff');
        g.fillStyle = grad;
        g.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // distant hills + clouds (parallax)
      if (!inVault) {
      g.fillStyle = '#7cc46f';
      for (let i = 0; i < 6; i++) {
        const hx = ((i * 130 - camX * 0.3) % (VIEW_W + 160)) - 80;
        g.beginPath();
        g.arc(hx + 60, 212, 52, Math.PI, 0);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 170 - camX * 0.5) % (VIEW_W + 220)) - 100;
        const cy = 30 + (i % 3) * 22;
        g.beginPath();
        g.arc(cx, cy, 10, 0, Math.PI * 2);
        g.arc(cx + 12, cy - 4, 12, 0, Math.PI * 2);
        g.arc(cx + 26, cy, 10, 0, Math.PI * 2);
        g.fill();
      }
      }

      const x0 = Math.floor(camX / TILE);
      const x1 = Math.min(level.cols - 1, x0 + Math.ceil(VIEW_W / TILE) + 1);
      for (let ty = 0; ty < ROWS; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          const idx = ty * level.cols + tx;
          const t = tiles[idx];
          if (t === T_EMPTY) continue;
          const img = sprites.tiles[t];
          if (!img) continue;
          let oy = 0;
          for (const bp of bumps) {
            if (bp.idx === idx) oy = -Math.sin((bp.t / 12) * Math.PI) * 5;
          }
          g.drawImage(img, Math.round(tx * TILE - camX), Math.round(ty * TILE + oy));
        }
      }
      for (const bp of bumps) bp.t--;
      bumps = bumps.filter((bp) => bp.t > 0);

      // coins
      const coinFrameUp = Math.floor(frame / 8) % 2 === 0;
      for (const idx of coinSet) {
        const tx = idx % level.cols;
        const ty = Math.floor(idx / level.cols);
        if (tx < x0 || tx > x1) continue;
        const bob = coinFrameUp ? 0 : 1;
        g.drawImage(sprites.coin, Math.round(tx * TILE - camX), ty * TILE + bob);
      }

      // entities
      for (const e of ents) {
        if (!e.alive) continue;
        const ex = Math.round(e.x - camX);
        if (ex < -20 || ex > VIEW_W + 20) continue;
        if (e.type === 'snaffle') {
          drawSnaffle(ex, Math.round(e.y), frame);
        } else if (e.type === 'shroom') {
          g.drawImage(sprites.shroom, ex, Math.round(e.y) - 2);
        } else if (e.type === 'coinpop') {
          g.drawImage(sprites.coin, ex, Math.round(e.y));
        }
      }

      // squash marks
      for (const p of parts) {
        if (p.c === 'flat') {
          g.fillStyle = '#9b59d0';
          ellipse(Math.round(p.x - camX), Math.round(p.y), 7, 2.6);
        } else {
          g.fillStyle = p.c;
          g.fillRect(Math.round(p.x - camX), Math.round(p.y), 3, 3);
        }
      }

      // player (blink while invincible)
      if (player.inv % 8 < 5) {
        const px = player.x - camX - 3;
        const py = player.y;
        const walking = player.onGround && Math.abs(player.vx) > 0.2;
        g.save();
        g.translate(px, py + (player.big ? -2 : 0));
        g.scale(1, player.big ? 1.9 : 1);
        drawCapy(walking ? player.anim : 0, !player.onGround, 'orange');
        g.restore();
      }

      // HUD
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, 0, VIEW_W, 14);
      text(`SCORE ${String(score).padStart(6, '0')}`, 4, 3);
      text(`C${String(coins).padStart(2, '0')}`, 120, 3, '#ffd34e');
      text(`LIVES ${lives}`, 150, 3);
      text(`${levelIdx + 1}-${LEVELS.length}`, 226, 3);

      if (mode === 'clear') {
        text('LEVEL CLEAR!', 80, 96, '#fff');
      } else if (mode === 'over') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        text('GAME OVER', 92, 100, '#ff6b6b');
        text('RETURNING TO MENU', 60, 120, '#ccc');
      } else if (mode === 'win') {
        g.fillStyle = 'rgba(0,0,0,0.55)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        text('YOU SAVED THE MEADOW!', 44, 88, '#ffd34e');
        text(`FINAL SCORE ${score}`, 64, 110);
        text('A WINNER IS CAPY', 68, 132, '#8ef0af');
      }
      if (frame < 180 && levelIdx === 0) {
        text('ARROWS / A-D MOVE', 64, 150, 'rgba(255,255,255,0.85)');
        text('SPACE JUMP · ESC MENU', 52, 164, 'rgba(255,255,255,0.85)');
      }
    };

    // ---- loop ----------------------------------------------------------------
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
      stopMusic();
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      canvas.removeEventListener('touchstart', ts);
      canvas.removeEventListener('touchmove', ts);
      canvas.removeEventListener('touchend', te);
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
