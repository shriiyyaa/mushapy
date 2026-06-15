import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { chipInit, sfx } from '../retro/chip';

/**
 * CAPY RUN 3D, flagship edition. An endless night sprint that evolves as you
 * survive: the Glowing Forest gives way to Crystal Canyon, then the Cloud
 * Steps near the moon. Lane-sweeping crystals, rolling logs, coin arcs,
 * magnet and shield power-ups, near-miss bonuses, an animated capybara with
 * galloping legs, camera FOV that stretches with speed, and a proper
 * tumbling death with screen shake.
 */

const LANES = [-2.4, 0, 2.4];
const PLAYER_Z = 6;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Props {
  onExit: () => void;
}

interface UiState {
  phase: 'ready' | 'run' | 'over';
  score: number;
  best: number;
  shield: boolean;
  magnet: boolean;
  frenzy: boolean;
  flash: string;
  biome: string;
}

const BIOMES = [
  { name: 'GLOWING FOREST', bg: new THREE.Color(0x0b0a1e), fog: new THREE.Color(0x120f2c) },
  { name: 'CRYSTAL CANYON', bg: new THREE.Color(0x160a24), fog: new THREE.Color(0x2c1238) },
  { name: 'CLOUD STEPS', bg: new THREE.Color(0x071528), fog: new THREE.Color(0x10294a) },
];
const BIOME_LEN = 350; // metres per biome before it blends into the next

export default function CapyRun({ onExit }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  const [ui, setUi] = useState<UiState>({
    phase: 'ready',
    score: 0,
    best: Number(localStorage.getItem('capyrun-best') ?? 0),
    shield: false,
    magnet: false,
    frenzy: false,
    flash: '',
    biome: BIOMES[0].name,
  });
  const phaseRef = useRef(ui.phase);
  phaseRef.current = ui.phase;
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const rand = mulberry32(777);
    const disposables: { dispose: () => void }[] = [];

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';

    const scene = new THREE.Scene();
    scene.background = BIOMES[0].bg.clone();
    scene.fog = new THREE.Fog(BIOMES[0].fog.clone(), 30, 95);
    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0x4a3f8f, 0x0c1d18, 1.0));
    const key = new THREE.DirectionalLight(0xb8c8ff, 0.5);
    key.position.set(-20, 40, 20);
    scene.add(key);

    // ---- track ------------------------------------------------------------
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x171238, roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    scene.add(ground);
    disposables.push(ground.geometry, groundMat);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x231c4e, roughness: 0.95 });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 300), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0, -100);
    scene.add(path);
    disposables.push(path.geometry, pathMat);

    const DOTS = 46;
    const dotGeo = new THREE.SphereGeometry(0.07, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x6fe7b5 });
    const dots = new THREE.InstancedMesh(dotGeo, dotMat, DOTS);
    const dotZ = new Float32Array(DOTS);
    const dotX = new Float32Array(DOTS);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < DOTS; i++) {
      dotZ[i] = -rand() * 140;
      dotX[i] = (i % 2 === 0 ? -1 : 1) * 4.3;
      m4.setPosition(dotX[i], 0.06, dotZ[i]);
      dots.setMatrixAt(i, m4);
    }
    scene.add(dots);
    disposables.push(dotGeo, dotMat);

    // ---- sky --------------------------------------------------------------
    const SN = 700;
    const sp = new Float32Array(SN * 3);
    for (let i = 0; i < SN; i++) {
      const a = rand() * Math.PI * 2;
      const r = 70 + rand() * 60;
      sp[i * 3] = Math.cos(a) * r;
      sp[i * 3 + 1] = 12 + rand() * 80;
      sp[i * 3 + 2] = Math.sin(a) * r - 50;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sMat = new THREE.PointsMaterial({
      size: 0.35,
      color: 0xcdd8ff,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const stars = new THREE.Points(sGeo, sMat);
    stars.frustumCulled = false;
    scene.add(stars);
    disposables.push(sGeo, sMat);

    const mc = document.createElement('canvas');
    mc.width = 256;
    mc.height = 256;
    const mctx = mc.getContext('2d')!;
    const mg = mctx.createRadialGradient(128, 128, 30, 128, 128, 128);
    mg.addColorStop(0, 'rgba(255,250,235,1)');
    mg.addColorStop(0.4, 'rgba(225,225,255,0.45)');
    mg.addColorStop(1, 'rgba(200,205,255,0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 256, 256);
    const mTex = new THREE.CanvasTexture(mc);
    const mMat = new THREE.SpriteMaterial({ map: mTex, transparent: true, depthWrite: false });
    const moon = new THREE.Sprite(mMat);
    moon.scale.setScalar(30);
    moon.position.set(-26, 30, -90);
    scene.add(moon);
    disposables.push(mTex, mMat);

    // ---- capybara with galloping legs --------------------------------------
    const capy = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xb08455, roughness: 0.9 });
    const furLight = new THREE.MeshStandardMaterial({ color: 0xcfa172, roughness: 0.9 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.6 });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xe8927d, roughness: 1 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf3922b, roughness: 0.7 });
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xffd64a, roughness: 0.7 });
    const sphere = new THREE.SphereGeometry(1, 18, 12);
    disposables.push(furMat, furLight, darkMat, shineMat, blushMat, beakMat, duckMat, sphere);

    const body = new THREE.Mesh(sphere, furMat);
    body.scale.set(0.55, 0.5, 0.8);
    body.position.y = 0.58;
    capy.add(body);
    const head = new THREE.Mesh(sphere, furMat);
    head.scale.set(0.38, 0.34, 0.42);
    head.position.set(0, 0.88, -0.62);
    capy.add(head);
    const snout = new THREE.Mesh(sphere, furLight);
    snout.scale.set(0.24, 0.18, 0.22);
    snout.position.set(0, 0.79, -0.95);
    capy.add(snout);
    for (const dx of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(sphere, furMat);
      ear.scale.setScalar(0.09);
      ear.position.set(dx, 1.15, -0.5);
      capy.add(ear);
      const eye = new THREE.Mesh(sphere, darkMat);
      eye.scale.setScalar(0.07);
      eye.position.set(dx * 1.8, 0.97, -0.82);
      capy.add(eye);
      // sparkly eye shine
      const shine = new THREE.Mesh(sphere, shineMat);
      shine.scale.setScalar(0.028);
      shine.position.set(dx * 1.8 + 0.03, 1.0, -0.88);
      capy.add(shine);
      // rosy cheek
      const cheek = new THREE.Mesh(sphere, blushMat);
      cheek.scale.set(0.07, 0.05, 0.05);
      cheek.position.set(dx * 2.6, 0.84, -0.78);
      capy.add(cheek);
    }
    // a little duckling riding on the capybara's head
    const duckBody = new THREE.Mesh(sphere, duckMat);
    duckBody.scale.set(0.17, 0.14, 0.2);
    duckBody.position.set(0, 1.16, -0.5);
    capy.add(duckBody);
    const duckHead = new THREE.Mesh(sphere, duckMat);
    duckHead.scale.setScalar(0.12);
    duckHead.position.set(0, 1.33, -0.66);
    capy.add(duckHead);
    const beak = new THREE.Mesh(sphere, beakMat);
    beak.scale.set(0.05, 0.035, 0.07);
    beak.position.set(0, 1.31, -0.8);
    capy.add(beak);
    const duckEye = new THREE.Mesh(sphere, darkMat);
    duckEye.scale.setScalar(0.022);
    duckEye.position.set(0.06, 1.37, -0.73);
    capy.add(duckEye);
    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.3, -0.42], [0.3, -0.42], [-0.3, 0.46], [0.3, 0.46]]) {
      const leg = new THREE.Mesh(sphere, furMat);
      leg.scale.set(0.11, 0.24, 0.11);
      leg.position.set(lx, 0.18, lz);
      capy.add(leg);
      legs.push(leg);
    }
    capy.position.set(0, 0, PLAYER_Z);
    scene.add(capy);
    const lantern = new THREE.PointLight(0xffd9a0, 14, 12, 2);
    scene.add(lantern);

    // shield bubble around the capybara
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x5fd4ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 12), shieldMat);
    shieldBubble.visible = false;
    capy.add(shieldBubble);
    disposables.push(shieldMat, shieldBubble.geometry);

    // ---- entity factories ----------------------------------------------------
    const ACCENTS = ['#e887c8', '#9d7bff', '#5fd4ff', '#6fe7b5', '#ff9e6b'];
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xcfc2ab, roughness: 0.9 });
    const capGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const stemGeo = new THREE.CylinderGeometry(0.22, 0.34, 1, 10);
    const crystalGeo = new THREE.ConeGeometry(0.55, 2.6, 6);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x5fd4ff,
      emissive: 0x2a9fd4,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    });
    const coinGeo = new THREE.TorusGeometry(0.34, 0.13, 10, 18);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd34e,
      emissive: 0xc89110,
      emissiveIntensity: 0.7,
      roughness: 0.35,
    });
    const logGeo = new THREE.CylinderGeometry(0.5, 0.5, 8.2, 12);
    logGeo.rotateZ(Math.PI / 2);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.9 });
    const orbGeo = new THREE.SphereGeometry(0.42, 16, 12);
    const magnetMat = new THREE.MeshStandardMaterial({
      color: 0xffd34e,
      emissive: 0xffaa00,
      emissiveIntensity: 1.4,
    });
    const shieldOrbMat = new THREE.MeshStandardMaterial({
      color: 0x5fd4ff,
      emissive: 0x2a9fd4,
      emissiveIntensity: 1.4,
    });
    const starGeo = new THREE.OctahedronGeometry(0.5);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xff8a3c,
      emissive: 0xff5a2a,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    disposables.push(
      stemMat, capGeo, stemGeo, crystalGeo, crystalMat, coinGeo, coinMat,
      logGeo, logMat, orbGeo, magnetMat, shieldOrbMat, starGeo, starMat,
    );
    const capMatCache = new Map<string, THREE.MeshStandardMaterial>();
    const capMat = (hex: string) => {
      let m = capMatCache.get(hex);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.5,
          roughness: 0.5,
        });
        capMatCache.set(hex, m);
        disposables.push(m);
      }
      return m;
    };

    type Kind = 'low' | 'tall' | 'coin' | 'log' | 'magnet' | 'shield' | 'star';
    interface Ent {
      group: THREE.Group;
      kind: Kind;
      z: number;
      live: boolean;
      missed?: boolean;
      osc?: { amp: number; spd: number; phase: number };
      yBase?: number;
    }
    const ents: Ent[] = [];

    const makeLowShroom = (): THREE.Group => {
      const g = new THREE.Group();
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.scale.y = 0.8;
      stem.position.y = 0.4;
      g.add(stem);
      const cap = new THREE.Mesh(capGeo, capMat(ACCENTS[(rand() * ACCENTS.length) | 0]));
      cap.scale.set(0.85, 0.6, 0.85);
      cap.position.y = 0.78;
      g.add(cap);
      return g;
    };
    const makeTallCrystal = (): THREE.Group => {
      const g = new THREE.Group();
      const c = new THREE.Mesh(crystalGeo, crystalMat);
      c.position.y = 1.3;
      g.add(c);
      const c2 = new THREE.Mesh(crystalGeo, crystalMat);
      c2.scale.setScalar(0.5);
      c2.position.set(0.45, 0.65, 0.1);
      c2.rotation.z = -0.3;
      g.add(c2);
      return g;
    };
    const makeEnt = (kind: Kind): THREE.Group => {
      if (kind === 'low') return makeLowShroom();
      if (kind === 'tall') return makeTallCrystal();
      if (kind === 'log') {
        const g = new THREE.Group();
        const log = new THREE.Mesh(logGeo, logMat);
        log.position.y = 0.5;
        g.add(log);
        return g;
      }
      if (kind === 'magnet' || kind === 'shield') {
        const g = new THREE.Group();
        const orb = new THREE.Mesh(orbGeo, kind === 'magnet' ? magnetMat : shieldOrbMat);
        orb.position.y = 1.1;
        g.add(orb);
        return g;
      }
      if (kind === 'star') {
        const g = new THREE.Group();
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.y = 1.1;
        g.add(star);
        return g;
      }
      const g = new THREE.Group();
      const c = new THREE.Mesh(coinGeo, coinMat);
      c.position.y = 1.0;
      g.add(c);
      return g;
    };

    const spawn = (kind: Kind, lane: number, z: number, osc?: Ent['osc'], yBase = 0) => {
      const group = makeEnt(kind);
      group.position.set(kind === 'log' ? 0 : LANES[lane], yBase, z);
      scene.add(group);
      ents.push({ group, kind, z, live: true, osc, yBase });
    };

    // ---- biome scenery: each side prop carries all three variants ------------
    interface Prop {
      group: THREE.Group;
      variants: THREE.Group[];
    }
    const props: Prop[] = [];
    const cloudTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const x = c.getContext('2d')!;
      const gr = x.createRadialGradient(64, 64, 8, 64, 64, 64);
      gr.addColorStop(0, 'rgba(210,220,255,0.9)');
      gr.addColorStop(1, 'rgba(210,220,255,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c);
      disposables.push(tex);
      return tex;
    })();
    for (let i = 0; i < 26; i++) {
      const holder = new THREE.Group();
      // forest mushroom
      const mush = new THREE.Group();
      {
        const stem = new THREE.Mesh(stemGeo, stemMat);
        const h = 2 + rand() * 5;
        stem.scale.set(1.6, h, 1.6);
        stem.position.y = h / 2;
        mush.add(stem);
        const cap = new THREE.Mesh(capGeo, capMat(ACCENTS[(rand() * ACCENTS.length) | 0]));
        const r = 1.6 + rand() * 1.8;
        cap.scale.set(r, r * 0.62, r);
        cap.position.y = h;
        mush.add(cap);
      }
      // canyon crystal cluster
      const cluster = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(crystalGeo, crystalMat);
        const s = 1.2 + rand() * 2.4;
        c.scale.setScalar(s);
        c.position.set((rand() - 0.5) * 2, s * 1.2, (rand() - 0.5) * 2);
        c.rotation.z = (rand() - 0.5) * 0.5;
        cluster.add(c);
      }
      // sky cloud puff
      const cloud = new THREE.Group();
      {
        const sprMat = new THREE.SpriteMaterial({
          map: cloudTex,
          transparent: true,
          depthWrite: false,
        });
        disposables.push(sprMat);
        const spr = new THREE.Sprite(sprMat);
        spr.scale.set(7 + rand() * 5, 3.5 + rand() * 2, 1);
        spr.position.y = 1.6 + rand() * 3;
        cloud.add(spr);
      }
      holder.add(mush);
      holder.add(cluster);
      holder.add(cloud);
      const side = rand() < 0.5 ? -1 : 1;
      holder.position.set(side * (7 + rand() * 8), 0, -rand() * 160);
      scene.add(holder);
      props.push({ group: holder, variants: [mush, cluster, cloud] });
    }
    const dressProp = (p: Prop, biomeIdx: number) => {
      p.variants.forEach((v, i) => {
        v.visible = i === Math.min(biomeIdx, 2);
      });
    };
    props.forEach((p) => dressProp(p, 0));

    // ---- game state -------------------------------------------------------------
    let lane = 1;
    let px = 0;
    let py = 0;
    let vy = 0;
    let speed = 14;
    let dist = 0;
    let spawnDist = 26;
    let running = false;
    let dead = false;
    let deadT = 0;
    let coinsGot = 0;
    let bonus = 0;
    let lastShown = -1;
    let magnetT = 0;
    let frenzyT = 0; // double-points star frenzy timer
    let shield = false;
    let shake = 0;
    let biomeIdx = 0;
    let flashTimer: number | undefined;

    const flash = (msg: string) => {
      setUi((u) => ({ ...u, flash: msg }));
      window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => setUi((u) => ({ ...u, flash: '' })), 900);
    };

    const clearEnts = () => {
      for (const e of ents) scene.remove(e.group);
      ents.length = 0;
    };

    const start = () => {
      clearEnts();
      lane = 1;
      px = 0;
      py = 0;
      vy = 0;
      speed = 14;
      dist = 0;
      coinsGot = 0;
      bonus = 0;
      spawnDist = 26;
      magnetT = 0;
      frenzyT = 0;
      shield = false;
      shieldBubble.visible = false;
      shake = 0;
      running = true;
      dead = false;
      deadT = 0;
      lastShown = -1;
      biomeIdx = 0;
      props.forEach((p) => dressProp(p, 0));
      capy.rotation.set(0, 0, 0);
      setUi((u) => ({
        ...u,
        phase: 'run',
        score: 0,
        shield: false,
        magnet: false,
        frenzy: false,
        flash: '',
        biome: BIOMES[0].name,
      }));
    };
    startRef.current = start;

    const totalScore = () => Math.floor(dist) + coinsGot * 10 + bonus;

    const gameOver = () => {
      if (dead) return;
      running = false;
      dead = true;
      deadT = 0;
      shake = 1;
      sfx.die();
      const score = totalScore();
      const best = Math.max(Number(localStorage.getItem('capyrun-best') ?? 0), score);
      localStorage.setItem('capyrun-best', String(best));
      window.setTimeout(() => {
        setUi((u) => ({ ...u, phase: 'over', score, best }));
      }, 700);
    };

    const hitObstacle = (e: Ent) => {
      if (shield) {
        shield = false;
        shieldBubble.visible = false;
        e.live = false;
        scene.remove(e.group);
        shake = 0.5;
        sfx.boom();
        flash('SHIELD SAVED YOU');
        setUi((u) => ({ ...u, shield: false }));
        return;
      }
      gameOver();
    };

    // ---- input ----------------------------------------------------------------
    const steer = (dir: -1 | 1) => {
      if (!running) return;
      lane = Math.max(0, Math.min(2, lane + dir));
      sfx.select();
    };
    const jump = () => {
      if (!running) {
        if (phaseRef.current !== 'run') startRef.current();
        return;
      }
      if (py < 0.05) {
        vy = 11.5;
        sfx.jump();
      }
    };
    const kd = (e: KeyboardEvent) => {
      chipInit();
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        exitRef.current();
        return;
      }
      if (k === 'arrowleft' || k === 'a') steer(-1);
      else if (k === 'arrowright' || k === 'd') steer(1);
      else if (k === ' ' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', kd);

    let touchX = 0;
    let touchY = 0;
    const tstart = (e: TouchEvent) => {
      chipInit();
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    };
    const tend = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1);
      else jump();
    };
    renderer.domElement.addEventListener('touchstart', tstart, { passive: true });
    renderer.domElement.addEventListener('touchend', tend);

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // ---- loop -------------------------------------------------------------------
    let raf = 0;
    let last = performance.now();
    const colA = new THREE.Color();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      const t = now / 1000;

      if (running) {
        speed = Math.min(36, speed + dt * 0.38);
        dist += speed * dt;
        if (magnetT > 0) {
          magnetT -= dt;
          if (magnetT <= 0) setUi((u) => ({ ...u, magnet: false }));
        }
        if (frenzyT > 0) {
          frenzyT -= dt;
          if (frenzyT <= 0) setUi((u) => ({ ...u, frenzy: false }));
        }

        // biome progression
        const bi = Math.min(2, Math.floor(dist / BIOME_LEN));
        if (bi !== biomeIdx) {
          biomeIdx = bi;
          props.forEach((p) => dressProp(p, bi));
          flash(BIOMES[bi].name);
          setUi((u) => ({ ...u, biome: BIOMES[bi].name }));
          sfx.power();
        }
        const target = BIOMES[Math.min(2, biomeIdx)];
        colA.copy(target.bg);
        (scene.background as THREE.Color).lerp(colA, dt * 2);
        (scene.fog as THREE.Fog).color.lerp(target.fog, dt * 2);

        // endless spawning, denser and meaner with speed
        spawnDist -= speed * dt;
        if (spawnDist <= 0) {
          const Z = -110;
          const hard = (speed - 14) / 22;
          const roll = rand();
          const l = (rand() * 3) | 0;
          if (roll < 0.24) spawn('low', l, Z);
          else if (roll < 0.44) spawn('tall', l, Z);
          else if (roll < 0.56 && hard > 0.12) {
            spawn('tall', 1, Z, { amp: 2.4, spd: 1.2 + rand() * 1.2, phase: rand() * 6.28 });
          } else if (roll < 0.68 && hard > 0.06) {
            spawn('log', 1, Z);
            // reward arc over the log
            for (let c = 0; c < 3; c++) spawn('coin', 1, Z - 1.2 + c * 1.2, undefined, 1.3);
          } else if (roll < 0.8) {
            spawn('tall', l, Z);
            spawn('low', (l + 1 + ((rand() * 2) | 0)) % 3, Z - 4);
          } else if (roll < 0.86) {
            const pu = rand();
            spawn(pu < 0.4 ? 'magnet' : pu < 0.72 ? 'shield' : 'star', (rand() * 3) | 0, Z);
          } else {
            for (let c = 0; c < 5; c++) spawn('coin', l, Z - c * 2.4);
          }
          spawnDist = Math.max(7.5, 17 - hard * 8) + rand() * 7;
        }

        // physics
        vy -= 32 * dt;
        py = Math.max(0, py + vy * dt);
        if (py === 0) vy = 0;
        px += (LANES[lane] - px) * Math.min(1, dt * 13);

        // entities toward the player
        for (const e of ents) {
          if (!e.live) continue;
          e.z += speed * dt;
          e.group.position.z = e.z;
          if (e.kind === 'coin') {
            e.group.rotation.y += dt * 6;
            // magnet pull
            if (magnetT > 0 && e.z > -16) {
              e.group.position.x += (px - e.group.position.x) * dt * 6;
              e.group.position.y += (py - (e.yBase ?? 0)) * dt * 3;
            }
          }
          if (e.kind === 'magnet' || e.kind === 'shield' || e.kind === 'star') {
            e.group.rotation.y += dt * 3;
            e.group.position.y = (e.yBase ?? 0) + Math.sin(t * 3 + e.z) * 0.15;
          }
          if (e.osc) e.group.position.x = Math.sin(t * e.osc.spd + e.osc.phase) * e.osc.amp;
          if (e.kind === 'log') e.group.rotation.x += speed * dt * 0.4;
          if (e.z > 14) {
            e.live = false;
            scene.remove(e.group);
            continue;
          }

          const lateral = Math.abs(e.group.position.x - px);
          const inWindow = Math.abs(e.z - PLAYER_Z) < 0.9;

          if (e.kind === 'log') {
            if (inWindow) {
              if (py < 0.95) hitObstacle(e);
              else if (!e.missed) {
                e.missed = true;
                bonus += 15 * (frenzyT > 0 ? 2 : 1);
                flash('JUMPED +15');
                sfx.coin();
              }
            }
            continue;
          }
          if (inWindow && lateral < 1.1) {
            if (e.kind === 'coin') {
              if (py < 1.8) {
                e.live = false;
                scene.remove(e.group);
                coinsGot += frenzyT > 0 ? 2 : 1;
                sfx.coin();
              }
            } else if (e.kind === 'star') {
              e.live = false;
              scene.remove(e.group);
              frenzyT = 8;
              sfx.power();
              flash('DOUBLE POINTS');
              setUi((u) => ({ ...u, frenzy: true }));
            } else if (e.kind === 'magnet') {
              e.live = false;
              scene.remove(e.group);
              magnetT = 7;
              sfx.power();
              flash('COIN MAGNET');
              setUi((u) => ({ ...u, magnet: true }));
            } else if (e.kind === 'shield') {
              e.live = false;
              scene.remove(e.group);
              shield = true;
              shieldBubble.visible = true;
              sfx.power();
              flash('SHIELD UP');
              setUi((u) => ({ ...u, shield: true }));
            } else if (e.kind === 'low') {
              if (py < 0.9) hitObstacle(e);
              else if (!e.missed) {
                e.missed = true;
                bonus += 10 * (frenzyT > 0 ? 2 : 1);
                flash('CLOSE +10');
                sfx.select();
              }
            } else {
              hitObstacle(e);
            }
          } else if (
            inWindow && !e.missed &&
            (e.kind === 'tall' || e.kind === 'low') &&
            lateral < 2.1
          ) {
            // near miss in the neighbouring lane
            e.missed = true;
            bonus += 5 * (frenzyT > 0 ? 2 : 1);
            flash('NEAR MISS +5');
            sfx.select();
          }
        }

        // drop finished entities so an endless run stays O(active), not O(ever spawned)
        let w = 0;
        for (let i = 0; i < ents.length; i++) if (ents[i].live) ents[w++] = ents[i];
        ents.length = w;

        // scenery + lane dots stream past
        for (const p of props) {
          p.group.position.z += speed * dt;
          if (p.group.position.z > 16) p.group.position.z -= 176;
        }
        for (let i = 0; i < DOTS; i++) {
          dotZ[i] += speed * dt;
          if (dotZ[i] > 12) dotZ[i] -= 150;
          m4.setPosition(dotX[i], 0.06, dotZ[i]);
          dots.setMatrixAt(i, m4);
        }
        dots.instanceMatrix.needsUpdate = true;

        const score = totalScore();
        if (score !== lastShown && score % 2 === 0) {
          lastShown = score;
          setUi((u) => (u.phase === 'run' ? { ...u, score } : u));
        }
      }

      // capybara pose: gallop, lean, tumble on death
      if (dead) {
        deadT += dt;
        capy.rotation.x += dt * 9;
        capy.position.y = Math.max(0, py + Math.sin(deadT * 6) * 0.2);
      } else {
        capy.position.y = py;
        capy.rotation.x = vy * -0.018;
        const gallop = running && py === 0 ? Math.sin(t * (8 + speed * 0.5)) : 0;
        capy.position.y += Math.abs(gallop) * 0.07;
        legs.forEach((leg, i) => {
          const phase = i % 2 === 0 ? 1 : -1;
          leg.position.y = 0.18 + Math.max(0, gallop * phase) * 0.12;
        });
      }
      capy.position.x = px;
      capy.rotation.z = (px - LANES[lane]) * -0.12;
      shieldBubble.position.y = 0.6;
      shieldBubble.scale.setScalar(1 + Math.sin(t * 5) * 0.04);
      lantern.position.set(px, py + 2, PLAYER_Z + 1);

      // camera: speed-stretched FOV, chase, shake on impact
      shake = Math.max(0, shake - dt * 1.8);
      const targetFov = 58 + ((speed - 14) / 22) * 9;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * dt * 3;
        camera.updateProjectionMatrix();
      }
      const sx = (Math.random() - 0.5) * shake * 0.5;
      const sy = (Math.random() - 0.5) * shake * 0.4;
      camera.position.set(px * 0.55 + sx, 3.4 + py * 0.3 + sy, PLAYER_Z + 7.5);
      camera.lookAt(px * 0.7, 1.1 + py * 0.4, PLAYER_Z - 8);

      moon.scale.setScalar(26 + Math.min(70, dist * 0.05));
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(flashTimer);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('touchstart', tstart);
      renderer.domElement.removeEventListener('touchend', tend);
      clearEnts();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="run3d">
      <button type="button" className="back-btn" onClick={() => exitRef.current()}>
        ◀ MENU
      </button>
      <div ref={hostRef} className="run3d-canvas" />
      <div className="crt-scanlines" aria-hidden="true" />
      {ui.phase === 'run' && (
        <>
          <div className="r3-score">{ui.score}</div>
          <div className="r3-badges">
            <span className="r3-biome">{ui.biome}</span>
            {ui.shield && <span className="r3-badge shield">SHIELD</span>}
            {ui.magnet && <span className="r3-badge magnet">MAGNET</span>}
            {ui.frenzy && <span className="r3-badge frenzy">2X</span>}
          </div>
          {ui.flash && <div className="r3-flash">{ui.flash}</div>}
        </>
      )}
      {ui.phase !== 'run' && (
        <div className="r3-overlay">
          {ui.phase === 'ready' ? (
            <>
              <h2 className="r3-title">CAPY RUN 3D</h2>
              <p className="r3-line">ARROWS / SWIPE TO DODGE · SPACE / TAP TO JUMP</p>
              <p className="r3-line">SURVIVE THE FOREST, THE CANYON, THE CLOUDS</p>
              {ui.best > 0 && <p className="r3-line gold">BEST {ui.best}</p>}
              <button type="button" className="r3-btn" onClick={() => startRef.current()}>
                PRESS SPACE TO RUN
              </button>
            </>
          ) : (
            <>
              <h2 className="r3-title">TRIPPED!</h2>
              <p className="r3-line gold">SCORE {ui.score}</p>
              <p className="r3-line">BEST {ui.best}</p>
              <button type="button" className="r3-btn" onClick={() => startRef.current()}>
                RUN AGAIN
              </button>
              <button type="button" className="r3-btn dim" onClick={() => exitRef.current()}>
                MENU
              </button>
            </>
          )}
          <p className="r3-line dim">ESC FOR MENU</p>
        </div>
      )}
    </div>
  );
}
