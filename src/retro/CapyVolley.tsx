import { useEffect, useRef } from 'react';
import { chipInit, sfx } from './chip';

/**
 * CAPY VOLLEY: original two-capybara volleyball in the slime-volley tradition.
 * Bop the ball over the net and land it on the rival's sand. First to 5 wins.
 * Play a friend on one keyboard, or take on the CPU capy.
 *
 *   LEFT capy   A / D move, W jump
 *   RIGHT capy  < / > move, ^ jump   (the CPU drives this side in 1P)
 */

const VIEW_H = 224;
const SLIME_R = 22;
const BALL_R = 7;
const NET_W = 6;
const NET_H = 52;
const GRAV_P = 0.46;
const GRAV_B = 0.27;
const JUMP_V = -8.6;
const MOVE_V = 3.6;
const BALL_MAX = 9.2;
const WIN_SCORE = 5;

interface Props {
  onExit: () => void;
}

export default function CapyVolley({ onExit }: Props) {
  const hostRef = useRef<HTMLCanvasElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  useEffect(() => {
    const canvas = hostRef.current;
    if (!canvas) return;
    const VIEW_W = Math.max(
      320,
      Math.min(560, Math.floor((VIEW_H * window.innerWidth) / window.innerHeight / 2) * 2),
    );
    // Render at true display resolution with smoothing on, so the capy
    // characters and ball are drawn as clean, non-pixelated curves.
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
      g.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
      g.imageSmoothingEnabled = true;
    };
    fit();
    window.addEventListener('resize', fit);
    chipInit();

    const GROUND_Y = VIEW_H - 22;
    const NET_X = VIEW_W / 2;
    const NET_TOP = GROUND_Y - NET_H;

    let mode: 'select' | 'play' | 'point' | 'over' = 'select';
    let twoPlayer = false;
    let menuSel = 0; // 0 = vs CPU, 1 = 2P
    let frame = 0;
    let pointT = 0;
    let scoreL = 0;
    let scoreR = 0;
    let winner = 0; // 1 left, 2 right
    let serveTo: 1 | 2 = 1;
    let flash = ''; // brief banner text
    let wind = 0; // a sea breeze that nudges the ball, shifting every rally
    let windT = 220;

    interface Slime {
      x: number;
      y: number; // foot y (== GROUND_Y when down)
      vx: number;
      vy: number;
      onGround: boolean;
    }
    const L: Slime = { x: VIEW_W * 0.25, y: GROUND_Y, vx: 0, vy: 0, onGround: true };
    const R: Slime = { x: VIEW_W * 0.75, y: GROUND_Y, vx: 0, vy: 0, onGround: true };
    const ball = { x: VIEW_W * 0.25, y: 60, vx: 0, vy: 0 };

    const serve = (to: 1 | 2) => {
      serveTo = to;
      ball.x = to === 1 ? VIEW_W * 0.25 : VIEW_W * 0.75;
      ball.y = 50;
      ball.vx = 0;
      ball.vy = 0;
      L.x = VIEW_W * 0.25;
      L.y = GROUND_Y;
      L.vx = L.vy = 0;
      L.onGround = true;
      R.x = VIEW_W * 0.75;
      R.y = GROUND_Y;
      R.vx = R.vy = 0;
      R.onGround = true;
    };

    const startMatch = () => {
      scoreL = 0;
      scoreR = 0;
      winner = 0;
      serve(1);
      mode = 'play';
    };

    // ---- input ----
    const keys = new Set<string>();
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        exitRef.current();
        return;
      }
      if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', ' ', 'enter', '1', '2'].includes(
          k,
        )
      ) {
        e.preventDefault();
      }
      keys.add(k);
      chipInit();
      if (mode === 'select') {
        if (k === 'arrowup' || k === 'arrowdown' || k === 'w' || k === 's') {
          menuSel = menuSel === 0 ? 1 : 0;
          sfx.select();
        } else if (k === '1') {
          twoPlayer = false;
          startMatch();
        } else if (k === '2') {
          twoPlayer = true;
          startMatch();
        } else if (k === 'enter' || k === ' ') {
          twoPlayer = menuSel === 1;
          startMatch();
        }
      } else if (mode === 'over' && (k === 'enter' || k === ' ')) {
        mode = 'select';
      }
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    // touch: left third = move left, middle third = move right, right = jump.
    // Tapping the title/result screens starts a 1P-vs-CPU match.
    const touch = { left: false, right: false, jump: false };
    const readZones = (e: TouchEvent) => {
      touch.left = touch.right = touch.jump = false;
      for (let i = 0; i < e.touches.length; i++) {
        const tx = e.touches[i].clientX / window.innerWidth;
        if (tx < 1 / 3) touch.left = true;
        else if (tx < 2 / 3) touch.right = true;
        else touch.jump = true;
      }
    };
    const ts = (e: TouchEvent) => {
      e.preventDefault();
      chipInit();
      if (mode === 'select') {
        twoPlayer = false;
        startMatch();
        return;
      }
      if (mode === 'over') {
        mode = 'select';
        return;
      }
      readZones(e);
    };
    const tmv = (e: TouchEvent) => {
      e.preventDefault();
      readZones(e);
    };
    const te = (e: TouchEvent) => {
      e.preventDefault();
      readZones(e);
    };
    canvas.addEventListener('touchstart', ts, { passive: false });
    canvas.addEventListener('touchmove', tmv, { passive: false });
    canvas.addEventListener('touchend', te, { passive: false });

    // ---- CPU brain: track the ball, slip under it, jump to spike. Works for
    // either side, so it powers both the 1P opponent and the title demo. ----
    const driveBot = (s: Slime, side: 1 | 2) => {
      const loB = side === 1 ? SLIME_R : NET_X + NET_W / 2 + SLIME_R;
      const hiB = side === 1 ? NET_X - NET_W / 2 - SLIME_R : VIEW_W - SLIME_R;
      let targetX = side === 1 ? VIEW_W * 0.25 : VIEW_W * 0.75;
      const onMySide = side === 1 ? ball.x < NET_X + 10 : ball.x > NET_X - 10;
      const towardMe = side === 1 ? ball.vx < -0.3 : ball.vx > 0.3;
      if (onMySide || towardMe) {
        // crude landing prediction: roll the ball forward under gravity
        let px = ball.x;
        let py = ball.y;
        let pvx = ball.vx;
        let pvy = ball.vy;
        for (let i = 0; i < 90; i++) {
          pvy += GRAV_B;
          px += pvx;
          py += pvy;
          if (side === 1 ? px < BALL_R || px > NET_X : px > VIEW_W - BALL_R || px < NET_X) {
            pvx = -pvx;
          }
          if (py >= GROUND_Y - BALL_R) break;
        }
        targetX = Math.max(loB, Math.min(hiB, px));
      }
      const dx = targetX - s.x;
      if (dx < -2) s.vx = -MOVE_V;
      else if (dx > 2) s.vx = MOVE_V;
      else s.vx = 0;
      // jump to meet a high, close ball on my side
      const near = Math.abs(ball.x - s.x) < SLIME_R + 14;
      const high = ball.y < GROUND_Y - SLIME_R - 6;
      if (s.onGround && onMySide && near && high && ball.vy > -1) {
        s.vy = JUMP_V;
        s.onGround = false;
      }
    };

    const stepSlime = (s: Slime, loBound: number, hiBound: number) => {
      s.x += s.vx;
      s.x = Math.max(loBound, Math.min(hiBound, s.x));
      s.vy += GRAV_P;
      s.y += s.vy;
      if (s.y >= GROUND_Y) {
        s.y = GROUND_Y;
        s.vy = 0;
        s.onGround = true;
      } else {
        s.onGround = false;
      }
    };

    const hitSlime = (s: Slime) => {
      const dx = ball.x - s.x;
      const dy = ball.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < SLIME_R + BALL_R && dy <= 2) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        // push the ball clear of the dome
        ball.x = s.x + nx * (SLIME_R + BALL_R);
        ball.y = s.y + ny * (SLIME_R + BALL_R);
        const speed = Math.min(BALL_MAX, Math.max(6.5, Math.hypot(ball.vx, ball.vy) + 1.2));
        ball.vx = nx * speed + s.vx * 0.6;
        ball.vy = ny * speed + s.vy * 0.4;
        if (ball.vy > -2) ball.vy = -2; // always give it some lift
        sfx.bump();
      }
    };

    const scorePoint = (side: 1 | 2) => {
      if (side === 1) scoreL++;
      else scoreR++;
      flash = side === 1 ? 'LEFT POINT' : twoPlayer ? 'RIGHT POINT' : 'CPU POINT';
      sfx.coin();
      if (scoreL >= WIN_SCORE || scoreR >= WIN_SCORE) {
        winner = scoreL > scoreR ? 1 : 2;
        mode = 'over';
        sfx.clear();
      } else {
        mode = 'point';
        pointT = 0;
        // loser serves next
        serveTo = side === 1 ? 2 : 1;
      }
    };

    // advance the ball one tick; returns the scoring side if it hit the sand
    const stepBall = (): 0 | 1 | 2 => {
      ball.vy += GRAV_B;
      if (mode === 'play') ball.vx += wind;
      const sp = Math.hypot(ball.vx, ball.vy);
      if (sp > BALL_MAX) {
        ball.vx = (ball.vx / sp) * BALL_MAX;
        ball.vy = (ball.vy / sp) * BALL_MAX;
      }
      ball.x += ball.vx;
      ball.y += ball.vy;
      if (ball.x < BALL_R) {
        ball.x = BALL_R;
        ball.vx = Math.abs(ball.vx) * 0.9;
      }
      if (ball.x > VIEW_W - BALL_R) {
        ball.x = VIEW_W - BALL_R;
        ball.vx = -Math.abs(ball.vx) * 0.9;
      }
      if (ball.y < BALL_R) {
        ball.y = BALL_R;
        ball.vy = Math.abs(ball.vy);
      }
      // net: solid post in the middle
      if (ball.y + BALL_R > NET_TOP && Math.abs(ball.x - NET_X) < NET_W / 2 + BALL_R) {
        if (ball.y < NET_TOP + BALL_R) {
          ball.y = NET_TOP - BALL_R;
          ball.vy = -Math.abs(ball.vy) * 0.8;
        } else {
          ball.x = NET_X + (ball.x < NET_X ? -1 : 1) * (NET_W / 2 + BALL_R);
          ball.vx = -ball.vx * 0.8;
        }
      }
      hitSlime(L);
      hitSlime(R);
      if (ball.y >= GROUND_Y - BALL_R) {
        ball.y = GROUND_Y - BALL_R;
        return ball.x < NET_X ? 2 : 1;
      }
      return 0;
    };

    const step = () => {
      frame++;
      // the breeze shifts every so often during a live rally
      if (mode === 'play') {
        windT--;
        if (windT <= 0) {
          wind = [-0.07, -0.035, 0, 0, 0.035, 0.07][(Math.random() * 6) | 0];
          windT = 280 + ((Math.random() * 220) | 0);
        }
      }
      if (mode === 'point') {
        pointT++;
        if (pointT > 60) {
          serve(serveTo);
          mode = 'play';
        }
        return;
      }
      if (mode === 'select') {
        // attract demo: two CPU capys rally so the title shows the real game,
        // sliding left and right and leaping after the ball (not just bobbing)
        driveBot(L, 1);
        driveBot(R, 2);
        stepSlime(L, SLIME_R, NET_X - NET_W / 2 - SLIME_R);
        stepSlime(R, NET_X + NET_W / 2 + SLIME_R, VIEW_W - SLIME_R);
        const g = stepBall();
        if (g) serve(g === 1 ? 2 : 1);
        return;
      }
      if (mode !== 'play') return;

      // ---- controls ----
      // In 1P the right side is the CPU, so the human may use WASD *or* the
      // arrow keys, whichever they reach for. Both move left and right.
      const solo = !twoPlayer;
      L.vx = 0;
      if (keys.has('a') || touch.left || (solo && keys.has('arrowleft'))) L.vx = -MOVE_V;
      if (keys.has('d') || touch.right || (solo && keys.has('arrowright'))) L.vx = MOVE_V;
      const lJump = keys.has('w') || keys.has(' ') || touch.jump || (solo && keys.has('arrowup'));
      if (lJump && L.onGround) {
        L.vy = JUMP_V;
        L.onGround = false;
      }
      if (twoPlayer) {
        R.vx = 0;
        if (keys.has('arrowleft')) R.vx = -MOVE_V;
        if (keys.has('arrowright')) R.vx = MOVE_V;
        if (keys.has('arrowup') && R.onGround) {
          R.vy = JUMP_V;
          R.onGround = false;
        }
      } else {
        driveBot(R, 2);
      }

      stepSlime(L, SLIME_R, NET_X - NET_W / 2 - SLIME_R);
      stepSlime(R, NET_X + NET_W / 2 + SLIME_R, VIEW_W - SLIME_R);

      const scorer = stepBall();
      if (scorer) scorePoint(scorer);
    };

    // ---- render ----
    const text = (s: string, x: number, y: number, color = '#fff', size = 8) => {
      g.fillStyle = color;
      g.font = `${size}px "Press Start 2P", monospace`;
      g.textBaseline = 'top';
      g.fillText(s, x, y);
    };
    const centerText = (s: string, y: number, color: string, size = 8) => {
      g.font = `${size}px "Press Start 2P", monospace`;
      const w = g.measureText(s).width;
      text(s, Math.round((VIEW_W - w) / 2), y, color, size);
    };

    const dot = (cx: number, cy: number, r: number) => {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    };
    // a duck or an orange perched on a capy's head (cx = head centre, ty = top)
    const drawHat = (cx: number, ty: number, kind: 'orange' | 'duck') => {
      g.lineWidth = 1.3;
      if (kind === 'orange') {
        g.strokeStyle = '#b9560f';
        g.fillStyle = '#ff9f33';
        g.beginPath();
        g.arc(cx, ty - 2, 6, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#e0681a';
        g.beginPath();
        g.arc(cx, ty - 1, 5, 0.12 * Math.PI, 0.88 * Math.PI);
        g.fill();
        g.fillStyle = '#ffe3b0';
        dot(cx - 2.4, ty - 4, 1.4);
        g.fillStyle = '#5fbf52';
        g.beginPath();
        g.ellipse(cx + 2.4, ty - 7, 3, 1.5, -0.5, 0, Math.PI * 2);
        g.fill();
        return;
      }
      const ln = '#9a6a12';
      g.strokeStyle = ln;
      g.fillStyle = '#ffd64a';
      g.beginPath();
      g.ellipse(cx - 1, ty - 2, 6, 4.6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(cx + 3.6, ty - 7, 4, 0, Math.PI * 2);
      g.fillStyle = '#ffd64a';
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(cx + 6.6, ty - 8);
      g.lineTo(cx + 11, ty - 6.7);
      g.lineTo(cx + 6.6, ty - 5.4);
      g.closePath();
      g.fillStyle = '#f3922b';
      g.fill();
      g.stroke();
      g.fillStyle = ln;
      dot(cx + 3, ty - 8, 0.9);
    };

    const drawSlime = (s: Slime, color: string, dark: string, hat: 'orange' | 'duck') => {
      const x = s.x;
      const y = s.y;
      g.lineWidth = 1.3;
      g.strokeStyle = dark;
      // ears (behind dome)
      for (const ex of [x - 11, x + 11]) {
        g.beginPath();
        g.arc(ex, y - SLIME_R + 3, 3, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
        g.stroke();
      }
      g.fillStyle = dark;
      dot(x - 11, y - SLIME_R + 3, 1.3);
      dot(x + 11, y - SLIME_R + 3, 1.3);
      // dome body
      g.beginPath();
      g.arc(x, y, SLIME_R, Math.PI, 0);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.stroke();
      // eyes + shine
      g.fillStyle = '#241612';
      dot(x - 6, y - 12, 2.1);
      dot(x + 6, y - 12, 2.1);
      g.fillStyle = '#ffffff';
      dot(x - 5.3, y - 12.7, 0.8);
      dot(x + 6.7, y - 12.7, 0.8);
      // nose + smile
      g.fillStyle = dark;
      dot(x, y - 9, 1.3);
      g.strokeStyle = dark;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x - 1.4, y - 8, 1.4, 0, Math.PI);
      g.arc(x + 1.4, y - 8, 1.4, 0, Math.PI);
      g.stroke();
      // blush
      g.fillStyle = 'rgba(232,146,125,0.8)';
      g.beginPath();
      g.ellipse(x - 11, y - 7, 2.4, 1.6, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x + 11, y - 7, 2.4, 1.6, 0, 0, Math.PI * 2);
      g.fill();
      // headwear
      drawHat(x, y - SLIME_R, hat);
    };

    // a plump little orange standing in for the volleyball
    const drawOrange = (cx: number, cy: number, spin: number) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(spin);
      g.fillStyle = '#ff9f33';
      g.beginPath();
      g.arc(0, 0, BALL_R, 0, Math.PI * 2);
      g.fill();
      // shaded underside
      g.fillStyle = '#e0681a';
      g.beginPath();
      g.arc(0, 1, BALL_R - 1, 0.2 * Math.PI, 0.8 * Math.PI);
      g.fill();
      // dimple + shine
      g.fillStyle = '#ffe3b0';
      g.fillRect(-BALL_R + 2, -BALL_R + 2, 2, 2);
      // little leaf on top
      g.fillStyle = '#5fbf52';
      g.fillRect(-1, -BALL_R - 2, 3, 3);
      g.fillStyle = '#3a8f34';
      g.fillRect(1, -BALL_R - 1, 2, 2);
      g.restore();
    };

    const render = () => {
      // sky + sun
      const sky = g.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#3aa0d8');
      sky.addColorStop(1, '#bfe9ff');
      g.fillStyle = sky;
      g.fillRect(0, 0, VIEW_W, GROUND_Y);
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(VIEW_W - 40, 36, 16, 0, Math.PI * 2);
      g.fill();
      // clouds
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 180 + frame * 0.3) % (VIEW_W + 80)) - 40;
        g.beginPath();
        g.arc(cx, 50 + i * 18, 12, 0, Math.PI * 2);
        g.arc(cx + 14, 50 + i * 18, 16, 0, Math.PI * 2);
        g.arc(cx + 30, 50 + i * 18, 11, 0, Math.PI * 2);
        g.fill();
      }
      // sand
      g.fillStyle = '#e8c878';
      g.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
      g.fillStyle = '#d4ad5c';
      g.fillRect(0, GROUND_Y, VIEW_W, 3);

      // net
      g.fillStyle = '#f4f4f4';
      g.fillRect(NET_X - NET_W / 2, NET_TOP, NET_W, NET_H);
      g.fillStyle = '#b9b9c4';
      for (let yy = NET_TOP + 4; yy < GROUND_Y; yy += 6) g.fillRect(NET_X - NET_W / 2, yy, NET_W, 2);

      drawSlime(L, '#b3742e', '#7c4e1c', 'orange');
      drawSlime(R, twoPlayer ? '#8e7bd0' : '#c0584f', twoPlayer ? '#5d4f96' : '#7c2e28', 'duck');

      // ball (a plump orange)
      drawOrange(Math.round(ball.x), Math.round(ball.y), ball.x * 0.04);

      // HUD scores
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, 0, VIEW_W, 16);
      text(`P1 ${scoreL}`, 8, 4, '#ffd34e');
      const rl = twoPlayer ? `P2 ${scoreR}` : `CPU ${scoreR}`;
      g.font = '8px "Press Start 2P", monospace';
      text(rl, VIEW_W - 8 - g.measureText(rl).width, 4, '#ffd34e');
      centerText(`FIRST TO ${WIN_SCORE}`, 4, '#ffffff');

      // wind indicator: a little gust banner blowing left or right
      if (wind !== 0 && mode === 'play') {
        const strong = Math.abs(wind) > 0.05;
        const arrow = wind > 0 ? (strong ? '>>>' : '>>') : (strong ? '<<<' : '<<');
        centerText(wind > 0 ? `WIND ${arrow}` : `${arrow} WIND`, 20, '#dff3ff');
      }

      if (mode === 'point') {
        centerText(flash, VIEW_H / 2 - 20, '#ffd34e', 10);
      }

      if (mode === 'select') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        centerText('CAPY VOLLEY', 54, '#8ef0af', 14);
        centerText('LAND THE BALL ON THEIR SAND', 86, '#cfd8e3');
        centerText('MIND THE SEA BREEZE', 104, '#bfe9ff');
        const opt = (label: string, y: number, on: boolean) => {
          centerText(`${on ? '> ' : '  '}${label}${on ? ' <' : ''}`, y, on ? '#ffd34e' : '#9aa3ad');
        };
        opt('1 PLAYER  VS CPU', 122, menuSel === 0);
        opt('2 PLAYERS', 144, menuSel === 1);
        centerText(' A/D MOVE  W JUMP', 176, '#7fa0c0');
        centerText('< > MOVE  ^ JUMP', 190, '#7fa0c0');
        if (frame % 60 < 40) centerText('ENTER TO START   ESC MENU', 208, '#8ef0af');
      } else if (mode === 'over') {
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, VIEW_W, VIEW_H);
        const who =
          winner === 1 ? 'LEFT CAPY WINS' : twoPlayer ? 'RIGHT CAPY WINS' : 'CPU WINS';
        centerText(who, 90, '#ffd34e', 12);
        centerText(`${scoreL} - ${scoreR}`, 118, '#fff', 12);
        if (frame % 60 < 40) centerText('ENTER FOR REMATCH', 150, '#8ef0af');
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
      canvas.removeEventListener('touchstart', ts);
      canvas.removeEventListener('touchmove', tmv);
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
