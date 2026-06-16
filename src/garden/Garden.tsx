import { useEffect, useRef, useState } from 'react';

/**
 * MUSHAPY GARDEN: a cozy glade where you grow your own glowing mushrooms.
 * Plant a spore in a plot, water it, and watch it sprout into a cute little
 * mushroom that lights up. Six species to discover; your patch keeps growing
 * between visits. No reading, just a calm grow-and-collect loop.
 */

const VIEW_W = 960;
const VIEW_H = 600;
const SAVE_KEY = 'garden-save-v1';
const GROW_MS = 24000; // time to fully grow if left unwatered

type Tool = 'plant' | 'water';

interface Species {
  id: string;
  cap: string;
  cap2: string;
  spot: string;
  glow: string; // "r,g,b"
  rare?: boolean;
}
const SPECIES: Species[] = [
  { id: 'red', cap: '#e5566a', cap2: '#bf3850', spot: '#fff4ec', glow: '255,150,150' },
  { id: 'pink', cap: '#ff9fb6', cap2: '#ef6f92', spot: '#fff4ec', glow: '255,170,198' },
  { id: 'blue', cap: '#74bcd8', cap2: '#3f93b4', spot: '#eaf7ff', glow: '150,210,235' },
  { id: 'gold', cap: '#f0b54c', cap2: '#d18f12', spot: '#fff2cf', glow: '255,210,120' },
  { id: 'purple', cap: '#b08fe0', cap2: '#8a63c4', spot: '#f3ecff', glow: '200,170,235' },
  { id: 'mint', cap: '#9ad6a6', cap2: '#5fae74', spot: '#eafff0', glow: '170,230,185' },
  { id: 'star', cap: '#cfd6ff', cap2: '#9aa6f0', spot: '#ffffff', glow: '205,215,255', rare: true },
];
const RARE_CHANCE = 0.08; // a starshroom is a lucky find

const PLOTS = [
  { x: 250, y: 326, s: 0.74 },
  { x: 404, y: 320, s: 0.74 },
  { x: 556, y: 320, s: 0.74 },
  { x: 712, y: 326, s: 0.74 },
  { x: 196, y: 446, s: 1.04 },
  { x: 372, y: 462, s: 1.08 },
  { x: 588, y: 462, s: 1.08 },
  { x: 764, y: 446, s: 1.04 },
];

interface PlotState {
  sp: number;
  planted: number; // epoch ms, 0 = empty
  boost: number; // progress added by watering
  popped: boolean;
}

interface Saved {
  plots: PlotState[];
  discovered: string[];
  night: boolean;
  music: boolean;
}

const emptyPlots = (): PlotState[] => PLOTS.map(() => ({ sp: 0, planted: 0, boost: 0, popped: false }));

const loadSave = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || '');
    const plots = Array.isArray(s.plots) && s.plots.length === PLOTS.length ? s.plots : emptyPlots();
    return {
      plots: plots.map((p: PlotState) => ({ sp: p.sp | 0, planted: Number(p.planted) || 0, boost: Number(p.boost) || 0, popped: !!p.popped })),
      discovered: Array.isArray(s.discovered) ? s.discovered : [],
      night: !!s.night,
      music: s.music !== false,
    };
  } catch {
    return { plots: emptyPlots(), discovered: [], night: false, music: true };
  }
};

export default function Garden() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const initial = loadSave();
  const [tool, setTool] = useState<Tool>('plant');
  const [night, setNight] = useState(initial.night);
  const [music, setMusic] = useState(initial.music);
  const [discovered, setDiscovered] = useState<string[]>(initial.discovered);

  const toolRef = useRef(tool);
  toolRef.current = tool;
  const nightRef = useRef(night);
  nightRef.current = night;
  const musicRef = useRef(music);
  musicRef.current = music;

  // ---- cozy ambient audio (started on a user gesture) ----------------------
  const audioRef = useRef<{ start: () => void; stop: () => void }>({ start: () => {}, stop: () => {} });
  useEffect(() => {
    let actx: AudioContext | null = null;
    let master: GainNode | null = null;
    let pad: OscillatorNode[] = [];
    let chordTimer = 0;
    let twinkleTimer = 0;
    const CHORDS = [
      [220, 277.18, 329.63],
      [196, 246.94, 293.66],
      [174.61, 220, 261.63],
      [164.81, 207.65, 261.63],
    ];
    let chordIdx = 0;
    const start = () => {
      if (actx) return;
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0;
      master.connect(actx.destination);
      const lp = actx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 850;
      lp.connect(master);
      pad = CHORDS[0].map((f) => {
        const o = actx!.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const gn = actx!.createGain();
        gn.gain.value = 0.16;
        o.connect(gn);
        gn.connect(lp);
        o.start();
        return o;
      });
      master.gain.linearRampToValueAtTime(0.1, actx.currentTime + 2.2);
      chordTimer = window.setInterval(() => {
        if (!actx) return;
        chordIdx = (chordIdx + 1) % CHORDS.length;
        const c = CHORDS[chordIdx];
        pad.forEach((o, i) => o.frequency.linearRampToValueAtTime(c[i], actx!.currentTime + 1.6));
      }, 7200);
      twinkleTimer = window.setInterval(() => {
        if (!actx || Math.random() > 0.6) return;
        const notes = [523.25, 587.33, 659.25, 783.99, 880];
        const o = actx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = notes[(Math.random() * notes.length) | 0];
        const gn = actx.createGain();
        const tnow = actx.currentTime;
        gn.gain.setValueAtTime(0, tnow);
        gn.gain.linearRampToValueAtTime(0.07, tnow + 0.03);
        gn.gain.exponentialRampToValueAtTime(0.0001, tnow + 1.3);
        o.connect(gn);
        gn.connect(master!);
        o.start(tnow);
        o.stop(tnow + 1.4);
      }, 2700);
    };
    const stop = () => {
      if (!actx) return;
      const a = actx;
      window.clearInterval(chordTimer);
      window.clearInterval(twinkleTimer);
      try {
        master?.gain.linearRampToValueAtTime(0, a.currentTime + 0.4);
      } catch {
        /* ignore */
      }
      window.setTimeout(() => {
        pad.forEach((o) => {
          try {
            o.stop();
          } catch {
            /* ignore */
          }
        });
        a.close().catch(() => {});
      }, 500);
      actx = null;
      master = null;
      pad = [];
    };
    audioRef.current.start = start;
    audioRef.current.stop = stop;
    return () => stop();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fit = () => {
      const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
      canvas.style.width = `${Math.round(VIEW_W * scale)}px`;
      canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
      canvas.width = Math.round(VIEW_W * dpr);
      canvas.height = Math.round(VIEW_H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    window.addEventListener('resize', fit);

    const GROUND_Y = 300;
    const LINE = '#3a2a18';

    const plots: PlotState[] = initial.plots.map((p) => ({ ...p }));
    const wig: number[] = PLOTS.map(() => 0);
    const discoveredSet = new Set(initial.discovered);
    let nightF = nightRef.current ? 1 : 0;
    let frame = 0;
    let audioStarted = false;

    interface Part {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      max: number;
      kind: 'spark' | 'drop' | 'heart';
      hue: string;
      size: number;
    }
    let parts: Part[] = [];
    interface Mote {
      x: number;
      y: number;
      r: number;
      s: number;
      ph: number;
    }
    const motes: Mote[] = [];
    for (let i = 0; i < 30; i++) {
      motes.push({ x: Math.random() * VIEW_W, y: 80 + Math.random() * (VIEW_H - 120), r: 1.2 + Math.random() * 2, s: 0.15 + Math.random() * 0.4, ph: Math.random() * 6.28 });
    }
    // little visitors: a few butterflies by day and a slow snail on the ground
    interface Bfly {
      x: number;
      y: number;
      vx: number;
      ph: number;
      hue: string;
    }
    const BHUE = ['#ff9fc0', '#ffd36b', '#b6a0f0'];
    const bflies: Bfly[] = [];
    for (let i = 0; i < 3; i++) {
      bflies.push({ x: Math.random() * VIEW_W, y: 120 + Math.random() * 150, vx: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.55), ph: Math.random() * 6.28, hue: BHUE[i % BHUE.length] });
    }
    const snail = { x: 130, dir: 1 as 1 | -1 };

    const save = () => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ plots, discovered: [...discoveredSet], night: nightRef.current, music: musicRef.current }));
      } catch {
        /* ignore */
      }
    };
    const progress = (p: PlotState, now: number) => (p.planted ? Math.max(0, Math.min(1, (now - p.planted) / GROW_MS + p.boost)) : 0);

    const sparkBurst = (x: number, y: number, n: number, hue: string) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const sp = 1 + Math.random() * 2.6;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, life: 0, max: 32 + Math.random() * 22, kind: 'spark', hue, size: 2 + Math.random() * 2.4 });
      }
    };
    const dropBurst = (x: number, y: number) => {
      for (let i = 0; i < 7; i++) {
        parts.push({ x: x + (Math.random() - 0.5) * 30, y: y - 30 - Math.random() * 20, vx: (Math.random() - 0.5) * 0.6, vy: 1.5 + Math.random() * 1.5, life: 0, max: 34, kind: 'drop', hue: '#9fd8ef', size: 2.4 + Math.random() * 1.6 });
      }
    };
    const heartUp = (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
        const sp = 1.2 + Math.random() * 1.8;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 48, kind: 'heart', hue: '#ff8fb0', size: 7 + Math.random() * 4 });
      }
    };

    // ---- input -------------------------------------------------------------
    const toV = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * VIEW_W, y: ((e.clientY - r.top) / r.height) * VIEW_H };
    };
    const onDown = (e: PointerEvent) => {
      const { x, y } = toV(e);
      if (musicRef.current && !audioStarted) {
        audioRef.current.start();
        audioStarted = true;
      }
      // nearest plot
      let hit = -1;
      let best = 1e9;
      for (let i = 0; i < PLOTS.length; i++) {
        const P = PLOTS[i];
        const d = Math.hypot(x - P.x, y - (P.y - 30 * P.s));
        if (d < 70 * P.s && d < best) {
          best = d;
          hit = i;
        }
      }
      const now = Date.now();
      if (hit < 0) {
        sparkBurst(x, y, 5, '#fff0c0');
        return;
      }
      const P = PLOTS[hit];
      const pl = plots[hit];
      const p = progress(pl, now);
      if (pl.planted === 0) {
        if (toolRef.current === 'plant') {
          // a lucky few are the rare starshroom; otherwise favour the common
          // kinds you have not discovered yet, so the collection fills nicely
          const rareIdx = SPECIES.findIndex((s) => s.rare);
          let pick: number;
          if (Math.random() < RARE_CHANCE && rareIdx >= 0) {
            pick = rareIdx;
          } else {
            const commons = SPECIES.map((_s, i) => i).filter((i) => !SPECIES[i].rare);
            const undisc = commons.filter((i) => !discoveredSet.has(SPECIES[i].id));
            pick = undisc.length && Math.random() < 0.6 ? undisc[(Math.random() * undisc.length) | 0] : commons[(Math.random() * commons.length) | 0];
          }
          pl.sp = pick;
          pl.planted = now;
          pl.boost = 0;
          pl.popped = false;
          sparkBurst(P.x, P.y - 10 * P.s, 8, '#cde6b0');
          save();
        }
        return;
      }
      // planted: water it, or tickle it when grown
      if (p >= 1) {
        wig[hit] = 1;
        heartUp(P.x, P.y - 64 * P.s, 3);
        sparkBurst(P.x, P.y - 54 * P.s, 8, `rgb(${SPECIES[pl.sp].glow})`);
      } else if (toolRef.current === 'water') {
        pl.boost = Math.min(1, pl.boost + 0.22);
        dropBurst(P.x, P.y - 30 * P.s);
        save();
      } else {
        // plant tool on a growing plot: a gentle water anyway, feels responsive
        pl.boost = Math.min(1, pl.boost + 0.1);
        dropBurst(P.x, P.y - 30 * P.s);
      }
    };
    canvas.addEventListener('pointerdown', onDown);

    // ---- drawing helpers ---------------------------------------------------
    const fillCircle = (x: number, y: number, r: number, c: string) => {
      g.beginPath();
      g.arc(x, y, r, 0, 6.28);
      g.fillStyle = c;
      g.fill();
    };
    const rr = (x: number, y: number, w: number, h: number, rad: number, c: string, stroke?: string, lw = 3) => {
      g.beginPath();
      g.roundRect(x, y, w, h, rad);
      g.fillStyle = c;
      g.fill();
      if (stroke) {
        g.lineWidth = lw;
        g.strokeStyle = stroke;
        g.stroke();
      }
    };
    const heartPath = (x: number, y: number, s: number) => {
      g.beginPath();
      g.moveTo(x, y + s * 0.7);
      g.bezierCurveTo(x - s * 1.4, y - s * 0.5, x - s * 0.7, y - s * 1.5, x, y - s * 0.5);
      g.bezierCurveTo(x + s * 0.7, y - s * 1.5, x + s * 1.4, y - s * 0.5, x, y + s * 0.7);
    };
    const ease = (x: number) => 1 - (1 - x) * (1 - x);

    // ---- scene -------------------------------------------------------------
    const drawGlade = () => {
      const top = mix([207, 230, 196], [36, 58, 60], nightF);
      const mid = mix([182, 207, 158], [26, 42, 46], nightF);
      const grad = g.createLinearGradient(0, 0, 0, GROUND_Y + 40);
      grad.addColorStop(0, rgb(top));
      grad.addColorStop(1, rgb(mid));
      g.fillStyle = grad;
      g.fillRect(0, 0, VIEW_W, VIEW_H);

      // moon or sun, glowing softly
      const orbX = 786;
      const orbY = 92;
      const og = g.createRadialGradient(orbX, orbY, 6, orbX, orbY, 120);
      og.addColorStop(0, nightF > 0.5 ? 'rgba(243,238,207,0.5)' : 'rgba(255,244,180,0.6)');
      og.addColorStop(1, 'rgba(255,244,180,0)');
      g.fillStyle = og;
      g.beginPath();
      g.arc(orbX, orbY, 120, 0, 6.28);
      g.fill();
      fillCircle(orbX, orbY, 34, nightF > 0.5 ? '#f3eecf' : '#fff2b0');
      if (nightF > 0.5) {
        g.fillStyle = rgb(mix([207, 230, 196], [36, 58, 60], 1));
        fillCircle(orbX + 12, orbY - 6, 30, rgb(mix([207, 230, 196], [36, 58, 60], 1)));
      }

      // distant canopy blobs
      for (let i = 0; i < 6; i++) {
        const cx = (i * 190 + (frame * 0.05) % 190) - 60;
        g.fillStyle = `rgba(${mix([120, 168, 110], [22, 48, 44], nightF).map((v) => v | 0).join(',')},0.5)`;
        g.beginPath();
        g.arc(cx, 70 + (i % 2) * 26, 70, 0, 6.28);
        g.fill();
      }

      // ground
      const soil = mix([122, 96, 58], [40, 34, 26], nightF);
      const soilD = mix([100, 76, 44], [30, 26, 20], nightF);
      g.fillStyle = rgb(soil);
      g.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
      // grassy top edge
      g.fillStyle = rgb(mix([108, 168, 84], [34, 70, 52], nightF));
      g.beginPath();
      g.moveTo(0, GROUND_Y);
      for (let x = 0; x <= VIEW_W; x += 26) {
        g.quadraticCurveTo(x + 6, GROUND_Y - 12, x + 13, GROUND_Y);
        g.quadraticCurveTo(x + 19, GROUND_Y + 6, x + 26, GROUND_Y);
      }
      g.lineTo(VIEW_W, GROUND_Y + 14);
      g.lineTo(0, GROUND_Y + 14);
      g.closePath();
      g.fill();
      // soil speckle
      g.fillStyle = rgb(soilD);
      for (let i = 0; i < 70; i++) {
        const sx = (i * 137) % VIEW_W;
        const sy = GROUND_Y + 24 + ((i * 89) % (VIEW_H - GROUND_Y - 30));
        g.fillRect(sx, sy, 3, 3);
      }

      // a cozy tree trunk framing the left
      g.fillStyle = rgb(mix([120, 86, 52], [40, 30, 22], nightF));
      g.beginPath();
      g.moveTo(-10, VIEW_H);
      g.lineTo(-10, 120);
      g.quadraticCurveTo(40, 90, 96, 120);
      g.lineTo(70, VIEW_H);
      g.closePath();
      g.fill();
      g.fillStyle = rgb(mix([96, 140, 74], [26, 56, 44], nightF));
      for (const [bx, by, br] of [[40, 96, 64], [110, 70, 50], [0, 50, 56]] as const) {
        g.beginPath();
        g.arc(bx, by, br, 0, 6.28);
        g.fill();
      }

      // little ferns / grass tufts on the ground
      g.strokeStyle = rgb(mix([86, 142, 70], [30, 64, 48], nightF));
      g.lineWidth = 3;
      for (const fx of [120, 470, 700, 880, 300]) {
        for (let b = -2; b <= 2; b++) {
          g.beginPath();
          g.moveTo(fx, GROUND_Y + 18);
          g.quadraticCurveTo(fx + b * 7, GROUND_Y - 6, fx + b * 13, GROUND_Y - 24);
          g.stroke();
        }
      }
    };

    const drawMound = (x: number, y: number, s: number) => {
      g.fillStyle = 'rgba(60,42,24,0.4)';
      g.beginPath();
      g.ellipse(x, y, 30 * s, 9 * s, 0, 0, 6.28);
      g.fill();
      g.fillStyle = `rgb(${mix([92, 68, 40], [44, 36, 26], nightF).map((v) => v | 0).join(',')})`;
      g.beginPath();
      g.ellipse(x, y - 3 * s, 24 * s, 9 * s, 0, 0, 6.28);
      g.fill();
    };

    // one cute mushroom, parameterised by species + size + how grown it is
    const drawMushroom = (x: number, y: number, scale: number, sp: Species, withFace: boolean, w: number, t: number, glowAmt: number) => {
      const bob = withFace ? Math.sin(t * 1.5 + x) * 2 : 0;
      const sq = w * 0.18;
      // glow
      if (glowAmt > 0.02) {
        const a = Math.min(0.6, glowAmt * (0.4 + nightF * 0.5));
        const rad = g.createRadialGradient(x, y - 30 * scale, 4, x, y - 30 * scale, 130 * scale);
        rad.addColorStop(0, `rgba(${sp.glow},${a})`);
        rad.addColorStop(1, `rgba(${sp.glow},0)`);
        g.fillStyle = rad;
        g.beginPath();
        g.arc(x, y - 30 * scale, 130 * scale, 0, 6.28);
        g.fill();
      }
      g.save();
      g.translate(x, y + bob);
      g.scale(scale * (1 + sq), scale * (1 - sq));
      const cream = '#f4ecd6';
      // stem
      rr(-22, -8, 44, 50, 18, cream, LINE, 3);
      if (withFace) {
        fillCircle(-9, 16, 4.6, LINE);
        fillCircle(9, 16, 4.6, LINE);
        fillCircle(-7.5, 14, 1.5, '#fff');
        fillCircle(10.5, 14, 1.5, '#fff');
        g.fillStyle = 'rgba(255,140,150,0.6)';
        g.beginPath();
        g.ellipse(-16, 24, 5.5, 3.6, 0, 0, 6.28);
        g.ellipse(16, 24, 5.5, 3.6, 0, 0, 6.28);
        g.fill();
        g.strokeStyle = LINE;
        g.lineWidth = 2;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 23, 4.4, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
        g.lineCap = 'butt';
      }
      // cap
      g.beginPath();
      g.moveTo(-40, -6);
      g.quadraticCurveTo(-46, -58, 0, -58);
      g.quadraticCurveTo(46, -58, 40, -6);
      g.closePath();
      const cg = g.createLinearGradient(0, -58, 0, -6);
      cg.addColorStop(0, sp.cap);
      cg.addColorStop(1, sp.cap2);
      g.fillStyle = cg;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = LINE;
      g.stroke();
      g.fillStyle = 'rgba(90,40,55,0.16)';
      g.beginPath();
      g.ellipse(0, -7, 39, 6, 0, 0, 6.28);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath();
      g.ellipse(-16, -38, 13, 7, -0.5, 0, 6.28);
      g.fill();
      g.fillStyle = sp.spot;
      fillCircle(-18, -28, 5.5, sp.spot);
      fillCircle(14, -34, 4.4, sp.spot);
      fillCircle(22, -18, 3.6, sp.spot);
      // the rare starshroom wears little orbiting twinkles
      if (sp.rare && withFace) {
        g.strokeStyle = 'rgba(255,255,255,0.92)';
        g.lineWidth = 1.6;
        for (let k = 0; k < 3; k++) {
          const a = t * 1.4 + k * 2.1;
          const tx = Math.cos(a) * 46;
          const ty = -34 + Math.sin(a) * 24;
          const rr2 = 2.6 + Math.sin(t * 4 + k) * 1.6;
          g.beginPath();
          g.moveTo(tx - rr2, ty);
          g.lineTo(tx + rr2, ty);
          g.moveTo(tx, ty - rr2);
          g.lineTo(tx, ty + rr2);
          g.stroke();
        }
      }
      g.restore();
    };

    const drawBfly = (bf: Bfly, t: number) => {
      const flap = Math.abs(Math.sin(t * 9 + bf.ph));
      g.save();
      g.globalAlpha = Math.max(0.12, 1 - nightF * 0.85);
      g.translate(bf.x, bf.y + Math.sin(t * 2 + bf.ph) * 8);
      g.scale(bf.vx < 0 ? -1 : 1, 1);
      g.fillStyle = bf.hue;
      const wr = 0.35 + flap * 0.65;
      g.beginPath();
      g.ellipse(-4, -3, 6 * wr, 8, -0.4, 0, 6.28);
      g.fill();
      g.beginPath();
      g.ellipse(-3, 4, 5 * wr, 6, 0.4, 0, 6.28);
      g.fill();
      g.beginPath();
      g.ellipse(4, -3, 6 * wr, 8, 0.4, 0, 6.28);
      g.fill();
      g.beginPath();
      g.ellipse(3, 4, 5 * wr, 6, -0.4, 0, 6.28);
      g.fill();
      g.fillStyle = '#3a2a18';
      g.beginPath();
      g.ellipse(0, 0, 1.8, 7, 0, 0, 6.28);
      g.fill();
      g.globalAlpha = 1;
      g.restore();
    };

    const drawSnail = (t: number) => {
      const bob = Math.sin(t * 4) * 1.2;
      g.save();
      g.translate(snail.x, GROUND_Y + 14 + bob);
      g.scale(snail.dir, 1);
      g.lineWidth = 2;
      g.strokeStyle = LINE;
      // foot
      g.beginPath();
      g.moveTo(-17, 5);
      g.quadraticCurveTo(-19, -3, -10, -4);
      g.lineTo(11, -4);
      g.quadraticCurveTo(21, -2, 16, 7);
      g.closePath();
      g.fillStyle = '#ead9ad';
      g.fill();
      g.stroke();
      // head
      g.beginPath();
      g.ellipse(15, -5, 6, 5, 0, 0, 6.28);
      g.fillStyle = '#ead9ad';
      g.fill();
      g.stroke();
      // eyestalks
      g.beginPath();
      g.moveTo(16, -9);
      g.lineTo(18, -17);
      g.moveTo(12, -9);
      g.lineTo(10, -16);
      g.stroke();
      fillCircle(18, -18, 2, LINE);
      fillCircle(10, -17, 2, LINE);
      // spiral shell
      g.beginPath();
      g.arc(-3, -7, 11, 0, 6.28);
      g.fillStyle = '#dd9158';
      g.fill();
      g.strokeStyle = LINE;
      g.stroke();
      g.strokeStyle = '#a85e2e';
      g.beginPath();
      g.arc(-3, -7, 6.5, 0, 6.28);
      g.stroke();
      g.beginPath();
      g.arc(-3, -7, 2.6, 0, 6.28);
      g.stroke();
      g.restore();
    };

    // ---- loop --------------------------------------------------------------
    let raf = 0;
    let last = performance.now();
    let lastDisc = discoveredSet.size;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      frame++;
      const t = now / 1000;
      const ms = Date.now();
      nightF += ((nightRef.current ? 1 : 0) - nightF) * Math.min(1, dt * 3);

      // advance pops + wiggle
      for (let i = 0; i < plots.length; i++) {
        const pl = plots[i];
        if (pl.planted && !pl.popped && progress(pl, ms) >= 1) {
          pl.popped = true;
          wig[i] = 1;
          const P = PLOTS[i];
          const sp = SPECIES[pl.sp];
          sparkBurst(P.x, P.y - 50 * P.s, 16, `rgb(${sp.glow})`);
          heartUp(P.x, P.y - 60 * P.s, 3);
          discoveredSet.add(sp.id);
          save();
        }
        if (wig[i] > 0) wig[i] = Math.max(0, wig[i] - dt * 3);
      }
      if (discoveredSet.size !== lastDisc) {
        lastDisc = discoveredSet.size;
        setDiscovered([...discoveredSet]);
      }

      // particles
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === 'heart') p.vy -= 0.04;
        if (p.kind === 'drop') p.vy += 0.16;
        if (p.kind === 'spark') p.vy += 0.02;
        if (p.life >= p.max) parts.splice(i, 1);
      }

      // critters amble about
      for (const bf of bflies) {
        bf.x += bf.vx;
        if (bf.x < -24) {
          bf.x = VIEW_W + 24;
          bf.y = 110 + Math.random() * 150;
        } else if (bf.x > VIEW_W + 24) {
          bf.x = -24;
          bf.y = 110 + Math.random() * 150;
        }
      }
      snail.x += snail.dir * 0.35;
      if (snail.x > VIEW_W - 90) snail.dir = -1;
      else if (snail.x < 90) snail.dir = 1;

      // ---- draw ----
      drawGlade();

      // motes / fireflies
      for (const m of motes) {
        m.y -= m.s;
        m.x += Math.sin(t + m.ph) * 0.25;
        if (m.y < 40) m.y = VIEW_H - 20;
        g.globalAlpha = (nightF > 0.5 ? 0.55 : 0.22) * (0.5 + 0.5 * Math.sin(t * 2 + m.ph));
        fillCircle(m.x, m.y, m.r, nightF > 0.5 ? '#dff7a8' : '#fff7e0');
      }
      g.globalAlpha = 1;

      drawSnail(t);

      // plots, painted back to front
      for (let i = 0; i < PLOTS.length; i++) {
        const P = PLOTS[i];
        const pl = plots[i];
        drawMound(P.x, P.y, P.s);
        if (!pl.planted) continue;
        const p = progress(pl, ms);
        const sp = SPECIES[pl.sp];
        if (p < 0.14) {
          // a pale spore poking from the soil
          fillCircle(P.x, P.y - 8 * P.s, 5 * P.s, '#efe6cf');
          fillCircle(P.x - 2 * P.s, P.y - 10 * P.s, 1.6 * P.s, '#fff');
        } else {
          const grow = Math.min(1, (p - 0.14) / 0.86);
          const size = P.s * (0.36 + 0.64 * ease(grow));
          const glowAmt = p >= 1 ? 1 : Math.max(0, (p - 0.55) / 0.45);
          drawMushroom(P.x, P.y, size, sp, p >= 0.7, p >= 1 ? wig[i] : 0, t, glowAmt);
          // a grown mushroom puffs the occasional drifting spore
          if (p >= 1 && Math.random() < 0.01) {
            parts.push({ x: P.x + (Math.random() - 0.5) * 22, y: P.y - 44 * P.s, vx: (Math.random() - 0.5) * 0.3, vy: -0.5 - Math.random() * 0.4, life: 0, max: 70, kind: 'spark', hue: `rgb(${sp.glow})`, size: 1.6 + Math.random() * 1.4 });
          }
        }
      }

      // butterflies flit in front of the patch
      for (const bf of bflies) drawBfly(bf, t);

      // particles draw
      for (const p of parts) {
        const a = 1 - p.life / p.max;
        g.globalAlpha = Math.max(0, a);
        if (p.kind === 'heart') {
          g.fillStyle = p.hue;
          heartPath(p.x, p.y, p.size * (0.6 + a * 0.4));
          g.fill();
        } else {
          fillCircle(p.x, p.y, p.size, p.hue);
        }
      }
      g.globalAlpha = 1;

      // night vignette
      if (nightF > 0.02) {
        const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 200, VIEW_W / 2, VIEW_H / 2, 640);
        vg.addColorStop(0, 'rgba(8,12,16,0)');
        vg.addColorStop(1, `rgba(8,12,16,${0.5 * nightF})`);
        g.fillStyle = vg;
        g.fillRect(0, 0, VIEW_W, VIEW_H);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      canvas.removeEventListener('pointerdown', onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMusic = () => {
    const nextOn = !music;
    setMusic(nextOn);
    if (nextOn) audioRef.current.start();
    else audioRef.current.stop();
  };

  return (
    <div className={`burrow-stage is-garden${night ? ' is-night' : ''}`}>
      <div className="garden-collection" aria-label="species discovered">
        {SPECIES.map((s) => (
          <span key={s.id} className="gc-dot" style={{ background: discovered.includes(s.id) ? s.cap : undefined }} />
        ))}
        <span className="gc-count">{discovered.length} / {SPECIES.length}</span>
      </div>

      <div className="burrow-top">
        <button type="button" className="burrow-icon" onClick={() => setNight((n) => !n)} title={night ? 'make it day' : 'make it night'}>
          {night ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z" fill="#f3e6b0" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#f0a93c" /><g stroke="#f0a93c" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="2" x2="12" y2="5" /><line x1="12" y1="19" x2="12" y2="22" /><line x1="2" y1="12" x2="5" y2="12" /><line x1="19" y1="12" x2="22" y2="12" /><line x1="4.6" y1="4.6" x2="6.7" y2="6.7" /><line x1="17.3" y1="17.3" x2="19.4" y2="19.4" /><line x1="4.6" y1="19.4" x2="6.7" y2="17.3" /><line x1="17.3" y1="6.7" x2="19.4" y2="4.6" /></g></svg>
          )}
        </button>
        <button type="button" className={`burrow-icon${music ? ' on' : ''}`} onClick={toggleMusic} title={music ? 'music on' : 'music off'}>
          {music ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="#664229" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="2.6" fill="#664229" /><circle cx="16.5" cy="16" r="2.6" fill="#664229" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="#a08b72" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="2.6" fill="#a08b72" /><circle cx="16.5" cy="16" r="2.6" fill="#a08b72" /><line x1="3" y1="3" x2="21" y2="21" stroke="#b04a3a" strokeWidth="2" strokeLinecap="round" /></svg>
          )}
        </button>
      </div>

      <canvas ref={canvasRef} className="burrow-canvas" />

      <div className="burrow-dock">
        <button type="button" className={`burrow-tool${tool === 'plant' ? ' active' : ''}`} onClick={() => setTool('plant')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-7" stroke="#6a8f3a" strokeWidth="2.4" strokeLinecap="round" /><path d="M12 14c-4 0-6-2.4-6-6 3.4 0 6 1.6 6 6z" fill="#7fb24a" /><path d="M12 12c0-3.2 2-5.4 6-5.4-.2 3.6-2.4 5.4-6 5.4z" fill="#9cd05f" /></svg>
          <span>plant</span>
        </button>
        <button type="button" className={`burrow-tool${tool === 'water' ? ' active' : ''}`} onClick={() => setTool('water')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4 6 7.2 6 10.5A6 6 0 1 1 6 13.5C6 10.2 9 7 12 3z" fill="#67b6e0" /><path d="M9.5 13.5a2.5 2.5 0 0 0 2.5 2.5" fill="none" stroke="#eaf7ff" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <span>water</span>
        </button>
      </div>

      <p className="burrow-hint">{tool === 'plant' ? 'tap a mound to plant a spore' : 'tap a sprout to water it (tap a grown one to say hi)'}</p>
    </div>
  );
}

// ---- shared color helpers --------------------------------------------------
function mix(a: number[], b: number[], f: number): number[] {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function rgb(c: number[]): string {
  return `rgb(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0})`;
}
