import { useEffect, useRef, useState } from 'react';
import { SHROOM_IMG } from './shroomImages';

/**
 * FORAGER'S GUIDE: a real mushroom identification game. You are shown an
 * illustrated mushroom and a field clue (the name is hidden), and you decide
 * to FORAGE it or LEAVE IT. Get the edible-vs-poisonous call right to learn
 * its name and a real fact and add it to your field guide. Three wrong calls
 * and the walk is over. Facts are real; the disclaimer is too: this is a game,
 * never eat a wild mushroom on its say-so.
 */

const SAVE_KEY = 'forage-save-v1';

interface Shroom {
  id: string;
  name: string;
  edible: boolean;
  tag: string;
  clue: string;
  fact: string;
  form: 'classic' | 'funnel' | 'bolete' | 'morel' | 'oyster' | 'puffball' | 'maitake' | 'lionsmane';
  cap: string;
  cap2: string;
  stem?: string;
  spots?: boolean;
  ring?: boolean;
  volva?: boolean;
  flat?: boolean;
  brainy?: boolean;
  trueGills?: boolean;
}

const SHROOMS: Shroom[] = [
  { id: 'chanterelle', name: 'Chanterelle', edible: true, tag: 'Choice edible', form: 'funnel', cap: '#f2b042', cap2: '#e0902a', clue: 'Golden, funnel-shaped, with blunt forked ridges (not sharp gills) running down the stem.', fact: 'Its "gills" are shallow forked ridges, and it smells faintly of apricots.' },
  { id: 'porcini', name: 'Porcini (King Bolete)', edible: true, tag: 'Edible, prized', form: 'bolete', cap: '#a96a35', cap2: '#7d4d23', clue: 'Fat bulbous stem under a brown bun-like cap. The underside is a sponge of pores, not gills.', fact: 'A cornerstone of Italian cooking. Boletes have pores instead of gills.' },
  { id: 'morel', name: 'Morel', edible: true, tag: 'Edible (cook it)', form: 'morel', cap: '#a9885a', cap2: '#876a40', clue: 'A neat honeycomb of pits and ridges, and hollow all the way through when sliced.', fact: 'True morels are completely hollow inside and must be cooked. Beware the false morel.' },
  { id: 'oyster', name: 'Oyster Mushroom', edible: true, tag: 'Edible', form: 'oyster', cap: '#dcd2bb', cap2: '#bcae90', clue: 'Fan-shaped caps growing in shelving clusters on dead wood.', fact: 'One of the easiest edibles to grow at home, even on used coffee grounds.' },
  { id: 'maitake', name: 'Hen of the Woods', edible: true, tag: 'Edible, choice', form: 'maitake', cap: '#9c8157', cap2: '#6f5a39', clue: 'A big rosette of grey-brown ruffled fronds at the base of old oaks.', fact: 'Also called maitake. Single clumps can grow to over 20 kilograms.' },
  { id: 'puffball', name: 'Giant Puffball', edible: true, tag: 'Edible when young', form: 'puffball', cap: '#f3ecd8', cap2: '#ddd2b4', clue: 'A big white ball with no cap or stem, pure white all the way through inside.', fact: 'Only edible while pure white inside. Once it yellows it is all spores, too late.' },
  { id: 'shiitake', name: 'Shiitake', edible: true, tag: 'Edible, cultivated', form: 'classic', cap: '#7c4f2e', cap2: '#5a3820', stem: '#e9dcc2', flat: true, clue: 'Tan-brown umbrella cap, often cracked on top, on a tough fibrous stem.', fact: 'One of the most cultivated mushrooms on earth, grown on logs for centuries.' },
  { id: 'lionsmane', name: "Lion's Mane", edible: true, tag: 'Edible, medicinal', form: 'lionsmane', cap: '#f4ecd6', cap2: '#e6d8ba', clue: 'A white pom-pom of cascading icicle-like spines, no cap at all.', fact: 'Tastes faintly of crab and is studied for nerve and brain health.' },
  { id: 'deathcap', name: 'Death Cap', edible: false, tag: 'Deadly', form: 'classic', cap: '#a9bd83', cap2: '#7f9a5c', stem: '#f2ead6', ring: true, volva: true, clue: 'Greenish cap, white gills, a skirt-like ring, and a cup (volva) cradling the base.', fact: 'The deadliest mushroom on earth, behind about 90% of fatal poisonings. One cap can kill.' },
  { id: 'angel', name: 'Destroying Angel', edible: false, tag: 'Deadly', form: 'classic', cap: '#f4efe2', cap2: '#ddd5c2', stem: '#f7f1e4', ring: true, volva: true, clue: 'Pure white all over, with a ring on the stem and a sac at the base.', fact: 'Symptoms hide for 6 to 24 hours while amatoxins quietly destroy the liver.' },
  { id: 'flyagaric', name: 'Fly Agaric', edible: false, tag: 'Poisonous', form: 'classic', cap: '#e0463a', cap2: '#b8301f', stem: '#f4ecd6', spots: true, ring: true, clue: 'Bright red cap dotted with white warts. The storybook toadstool.', fact: 'The classic red-and-white toadstool. Toxic and hallucinogenic (muscimol, ibotenic acid).' },
  { id: 'webcap', name: 'Deadly Webcap', edible: false, tag: 'Deadly', form: 'classic', cap: '#bd7a36', cap2: '#8f5722', stem: '#caa66a', clue: 'Rusty orange-brown cap with a faint cobweb-like veil when young.', fact: 'Its toxin orellanine can wait up to three weeks before causing kidney failure.' },
  { id: 'falsemorel', name: 'False Morel', edible: false, tag: 'Toxic', form: 'morel', cap: '#9a4f33', cap2: '#6f3722', brainy: true, clue: 'Reddish-brown brain-like wrinkles, not a neat honeycomb, and not hollow inside.', fact: 'Contains gyromitrin, which the body turns into a chemical also used as rocket fuel.' },
  { id: 'jack', name: "Jack-o'-Lantern", edible: false, tag: 'Toxic', form: 'funnel', cap: '#ec7a26', cap2: '#cf5d12', trueGills: true, clue: 'Vivid orange with true sharp gills, in clumps on wood. Often mistaken for chanterelles.', fact: 'Its gills glow faintly in the dark. The toxin illudin causes violent cramps.' },
];

interface Saved {
  best: number;
  learned: string[];
}
const loadSave = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || '');
    return { best: Number(s.best) || 0, learned: Array.isArray(s.learned) ? s.learned : [] };
  } catch {
    return { best: 0, learned: [] };
  }
};

const LINE = '#3a2a18';

function paintShroom(g: CanvasRenderingContext2D, sp: Shroom) {
  const cx = 150;
  const base = 224;
  const ell = (x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 3) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 6.28);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.lineWidth = lw;
      g.strokeStyle = stroke;
      g.stroke();
    }
  };
  const capGrad = (top: number, bot: number) => {
    const gr = g.createLinearGradient(0, top, 0, bot);
    gr.addColorStop(0, sp.cap);
    gr.addColorStop(1, sp.cap2);
    return gr;
  };

  if (sp.form === 'classic') {
    const stem = sp.stem || '#efe3cb';
    // volva cup
    if (sp.volva) ell(cx, base - 4, 26, 16, '#f3ecd9', LINE, 3);
    // stem
    g.fillStyle = stem;
    g.strokeStyle = LINE;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 15, base);
    g.quadraticCurveTo(cx - 19, base - 60, cx - 13, base - 110);
    g.lineTo(cx + 13, base - 110);
    g.quadraticCurveTo(cx + 19, base - 60, cx + 15, base);
    g.closePath();
    g.fill();
    g.stroke();
    // ring / skirt
    if (sp.ring) {
      g.fillStyle = stem;
      g.beginPath();
      g.ellipse(cx, base - 86, 22, 7, 0, 0, 6.28);
      g.fill();
      g.stroke();
    }
    // gills under cap
    g.fillStyle = 'rgba(60,42,24,0.5)';
    g.beginPath();
    g.ellipse(cx, base - 112, 52, 12, 0, 0, 6.28);
    g.fill();
    // cap
    g.beginPath();
    if (sp.flat) {
      g.ellipse(cx, base - 122, 62, 30, 0, Math.PI, 0);
    } else {
      g.moveTo(cx - 64, base - 118);
      g.quadraticCurveTo(cx - 70, base - 178, cx, base - 178);
      g.quadraticCurveTo(cx + 70, base - 178, cx + 64, base - 118);
      g.closePath();
    }
    g.fillStyle = capGrad(base - 178, base - 118);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
    if (sp.spots) {
      g.fillStyle = '#fbf3e0';
      for (const [sx, sy, r] of [[-26, -150, 7], [12, -160, 6], [30, -138, 5], [-6, -134, 5]] as const) {
        g.beginPath();
        g.arc(cx + sx, base + sy, r, 0, 6.28);
        g.fill();
      }
    }
  } else if (sp.form === 'bolete') {
    // bulbous stem
    g.fillStyle = '#efe1c4';
    g.strokeStyle = LINE;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 16, base);
    g.quadraticCurveTo(cx - 40, base - 36, cx - 22, base - 96);
    g.lineTo(cx + 22, base - 96);
    g.quadraticCurveTo(cx + 40, base - 36, cx + 16, base);
    g.closePath();
    g.fill();
    g.stroke();
    // pore underside
    ell(cx, base - 100, 60, 14, '#d9c089');
    // thick cap
    g.beginPath();
    g.moveTo(cx - 66, base - 104);
    g.quadraticCurveTo(cx - 72, base - 168, cx, base - 168);
    g.quadraticCurveTo(cx + 72, base - 168, cx + 66, base - 104);
    g.closePath();
    g.fillStyle = capGrad(base - 168, base - 104);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
  } else if (sp.form === 'funnel') {
    // a trumpet / funnel widening upward
    g.fillStyle = capGrad(base - 150, base);
    g.strokeStyle = LINE;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 12, base);
    g.quadraticCurveTo(cx - 18, base - 70, cx - 62, base - 120);
    g.quadraticCurveTo(cx - 30, base - 150, cx, base - 138);
    g.quadraticCurveTo(cx + 30, base - 150, cx + 62, base - 120);
    g.quadraticCurveTo(cx + 18, base - 70, cx + 12, base);
    g.closePath();
    g.fill();
    g.stroke();
    // ridges (blunt) or true gills (sharp lines)
    g.strokeStyle = sp.trueGills ? 'rgba(40,26,12,0.6)' : 'rgba(120,80,30,0.5)';
    g.lineWidth = sp.trueGills ? 2 : 3;
    for (let i = -5; i <= 5; i++) {
      g.beginPath();
      g.moveTo(cx + i * 5, base - 10);
      g.lineTo(cx + i * 11, base - 110);
      g.stroke();
    }
  } else if (sp.form === 'morel') {
    // stem
    ell(cx, base - 16, 18, 22, '#efe3cb', LINE, 3);
    // ovoid cap
    g.beginPath();
    g.ellipse(cx, base - 96, 46, 70, 0, 0, 6.28);
    g.fillStyle = capGrad(base - 166, base - 26);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
    g.save();
    g.beginPath();
    g.ellipse(cx, base - 96, 44, 68, 0, 0, 6.28);
    g.clip();
    g.strokeStyle = 'rgba(40,26,12,0.55)';
    g.lineWidth = 2.4;
    if (sp.brainy) {
      // brain-like wandering wrinkles
      for (let r = 0; r < 7; r++) {
        g.beginPath();
        const y = base - 158 + r * 20;
        g.moveTo(cx - 46, y);
        for (let x = -40; x <= 40; x += 10) g.quadraticCurveTo(cx + x - 5, y + (r % 2 ? 8 : -8), cx + x + 5, y);
        g.stroke();
      }
    } else {
      // neat honeycomb pits
      for (let ry = -150; ry <= -40; ry += 18) {
        for (let rx = -40; rx <= 40; rx += 20) {
          g.beginPath();
          g.ellipse(cx + rx + ((ry / 18) % 2 ? 8 : 0), base + ry, 8, 9, 0, 0, 6.28);
          g.stroke();
        }
      }
    }
    g.restore();
  } else if (sp.form === 'oyster') {
    // shelving fans
    const fan = (x: number, y: number, w: number, h: number, c: string) => {
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x - w, y - h * 0.4, x - w, y - h);
      g.quadraticCurveTo(x, y - h * 1.3, x + w, y - h);
      g.quadraticCurveTo(x + w, y - h * 0.4, x, y);
      g.closePath();
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = LINE;
      g.stroke();
    };
    fan(cx + 20, base, 58, 64, sp.cap2);
    fan(cx - 18, base - 30, 64, 70, sp.cap);
    fan(cx + 30, base - 64, 52, 58, sp.cap);
  } else if (sp.form === 'puffball') {
    ell(cx, base - 4, 30, 12, 'rgba(60,42,24,0.35)');
    g.beginPath();
    g.ellipse(cx, base - 56, 70, 64, 0, 0, 6.28);
    g.fillStyle = capGrad(base - 120, base);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath();
    g.ellipse(cx - 22, base - 78, 16, 11, -0.5, 0, 6.28);
    g.fill();
  } else if (sp.form === 'maitake') {
    for (const [ox, oy, w, h, c] of [
      [-34, 6, 40, 46, sp.cap2],
      [24, 10, 40, 46, sp.cap2],
      [-12, -16, 46, 52, sp.cap],
      [30, -22, 38, 46, sp.cap],
      [-30, -34, 40, 48, sp.cap],
      [2, -52, 42, 50, sp.cap],
    ] as const) {
      g.beginPath();
      g.moveTo(cx + ox, base + oy);
      g.quadraticCurveTo(cx + ox - w, base + oy - h * 0.5, cx + ox - w * 0.6, base + oy - h);
      g.quadraticCurveTo(cx + ox, base + oy - h * 1.25, cx + ox + w * 0.6, base + oy - h);
      g.quadraticCurveTo(cx + ox + w, base + oy - h * 0.5, cx + ox, base + oy);
      g.closePath();
      g.fillStyle = c;
      g.fill();
      g.lineWidth = 2.6;
      g.strokeStyle = LINE;
      g.stroke();
    }
  } else {
    // lion's mane: a rounded mass with hanging spines
    g.beginPath();
    g.ellipse(cx, base - 64, 60, 56, 0, 0, 6.28);
    g.fillStyle = capGrad(base - 120, base - 10);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
    g.strokeStyle = 'rgba(120,96,60,0.5)';
    g.lineWidth = 2.4;
    for (let i = -5; i <= 5; i++) {
      const x = cx + i * 10;
      const len = 18 + Math.abs(i) * -1.5 + 16;
      g.beginPath();
      g.moveTo(x, base - 40);
      g.lineTo(x + 1, base - 40 + len);
      g.stroke();
    }
  }
}

export default function Forager() {
  const init = loadSave();
  const [cur, setCur] = useState(() => (Math.random() * SHROOMS.length) | 0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(init.best);
  const [mode, setMode] = useState<'play' | 'reveal' | 'over'>('play');
  const [result, setResult] = useState<{ correct: boolean; chose: boolean } | null>(null);
  const [learned, setLearned] = useState<string[]>(init.learned);
  const [guideOpen, setGuideOpen] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sp = SHROOMS[cur];
  const photo = SHROOM_IMG[sp.id];
  const usePhoto = !!photo && !failed.includes(sp.id);

  useEffect(() => {
    if (usePhoto) return; // a real photo is showing; no need to draw
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = 300 * dpr;
    c.height = 260 * dpr;
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 300, 260);
    paintShroom(g, sp);
  }, [sp, usePhoto]);

  const nextOne = () => {
    let n = cur;
    while (n === cur) n = (Math.random() * SHROOMS.length) | 0;
    setCur(n);
    setResult(null);
    setMode('play');
  };

  const choose = (forage: boolean) => {
    if (mode !== 'play') return;
    const correct = forage === sp.edible;
    setResult({ correct, chose: forage });
    setMode('reveal');
    if (correct) {
      const gain = 10 + streak * 2;
      const ns = score + gain;
      setScore(ns);
      setStreak((s) => s + 1);
      if (!learned.includes(sp.id)) {
        const nl = [...learned, sp.id];
        setLearned(nl);
        save(Math.max(best, ns), nl);
      }
    } else {
      setStreak(0);
      const nl = lives - 1;
      setLives(nl);
      if (nl <= 0) {
        const nb = Math.max(best, score);
        setBest(nb);
        save(nb, learned);
        window.setTimeout(() => setMode('over'), 1400);
      }
    }
  };

  const save = (b: number, l: string[]) => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ best: b, learned: l }));
    } catch {
      /* ignore */
    }
  };

  const restart = () => {
    setLives(3);
    setScore(0);
    setStreak(0);
    setResult(null);
    setMode('play');
    setCur((Math.random() * SHROOMS.length) | 0);
  };

  return (
    <div className="fg">
      <div className="fg-hud">
        <span className="fg-lives">
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 24 24" className={`fg-heart${i < lives ? '' : ' gone'}`} aria-hidden="true">
              <path d="M12 21s-7-4.6-9.4-9C1 9 2.5 5.5 6 5.5c2 0 3.2 1.2 4 2.3.8-1.1 2-2.3 4-2.3 3.5 0 5 3.5 3.4 6.5C19 16.4 12 21 12 21z" />
            </svg>
          ))}
        </span>
        <span className="fg-score">{score}{streak > 1 ? <em> · {streak} streak</em> : null}</span>
        <button type="button" className="fg-guidebtn" onClick={() => setGuideOpen(true)}>
          Field Guide {learned.length}/{SHROOMS.length}
        </button>
      </div>

      {mode === 'over' ? (
        <div className="fg-card fg-over">
          <h2>The walk is over</h2>
          <p className="fg-bigscore">{score}</p>
          <p className="fg-sub">best {best} · {learned.length} of {SHROOMS.length} species learned</p>
          <button type="button" className="fg-btn forage" onClick={restart}>
            forage again
          </button>
        </div>
      ) : (
        <div className="fg-card">
          <div className={`fg-art-wrap${mode === 'reveal' ? (result?.correct ? ' good' : ' bad') : ''}`}>
            {usePhoto ? (
              <img
                key={sp.id}
                className="fg-photo"
                src={photo}
                alt="a wild mushroom"
                onError={() => setFailed((f) => (f.includes(sp.id) ? f : [...f, sp.id]))}
              />
            ) : (
              <canvas ref={canvasRef} className="fg-art" style={{ width: 300, height: 260 }} />
            )}
          </div>

          {mode === 'play' ? (
            <>
              <p className="fg-clue">{sp.clue}</p>
              <div className="fg-actions">
                <button type="button" className="fg-btn leave" onClick={() => choose(false)}>
                  leave it
                </button>
                <button type="button" className="fg-btn forage" onClick={() => choose(true)}>
                  forage
                </button>
              </div>
            </>
          ) : (
            <div className="fg-reveal">
              <span className={`fg-verdict ${sp.edible ? 'ok' : 'bad'}`}>{sp.tag}</span>
              <h3 className="fg-name">{sp.name}</h3>
              <p className={`fg-judge ${result?.correct ? 'good' : 'bad'}`}>
                {result?.correct
                  ? sp.edible
                    ? 'Good eye, that one is safe.'
                    : 'Good call, you left a dangerous one.'
                  : result?.chose
                    ? sp.edible
                      ? 'It was safe, but no harm done.'
                      : 'You foraged a poisonous one.'
                    : 'That one was actually edible.'}
              </p>
              <p className="fg-fact">{sp.fact}</p>
              <button type="button" className="fg-btn forage" onClick={nextOne}>
                next
              </button>
            </div>
          )}
        </div>
      )}

      <p className="fg-disclaimer">
        A game, not a foraging guide. Never eat a wild mushroom based on this.
        {' · '}
        <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Photos: Wikimedia Commons</a>
      </p>

      {guideOpen && (
        <div className="fg-guide" role="dialog">
          <div className="fg-guide-inner">
            <div className="fg-guide-head">
              <h2>Field Guide</h2>
              <button type="button" className="fg-close" onClick={() => setGuideOpen(false)} aria-label="close">
                ×
              </button>
            </div>
            <div className="fg-guide-grid">
              {SHROOMS.map((s) => {
                const known = learned.includes(s.id);
                return (
                  <div key={s.id} className={`fg-gc${known ? '' : ' locked'}`}>
                    <span className="fg-gc-swatch" style={{ background: known ? s.cap : undefined }} />
                    {known ? (
                      <div className="fg-gc-text">
                        <strong>{s.name}</strong>
                        <span className={`fg-gc-tag ${s.edible ? 'ok' : 'bad'}`}>{s.tag}</span>
                        <small>{s.fact}</small>
                      </div>
                    ) : (
                      <div className="fg-gc-text">
                        <strong>? ? ?</strong>
                        <small>keep foraging to learn this one</small>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
