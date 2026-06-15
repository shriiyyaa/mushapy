/**
 * Chiptune engine: square-wave sfx and an original looping melody,
 * synthesized live. All tunes composed here, nothing sampled.
 */

let soundEnabled = (() => {
  try {
    return localStorage.getItem('capycade-sound') !== 'off';
  } catch {
    return true;
  }
})();

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(on: boolean) {
  soundEnabled = on;
  try {
    localStorage.setItem('capycade-sound', on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer: number | null = null;

export function chipInit() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.075;
    musicGain.connect(master);
  } catch {
    ctx = null;
  }
}

function blip(
  freq0: number,
  freq1: number,
  dur: number,
  gain: number,
  type: OscillatorType = 'square',
  dest?: GainNode,
) {
  if (!ctx || !master || !isSoundEnabled()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq0, t);
  if (freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(Math.max(freq1, 1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(dest ?? master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  jump: () => blip(240, 660, 0.18, 0.06),
  stomp: () => blip(300, 80, 0.12, 0.08),
  coin: () => {
    blip(1180, 1180, 0.06, 0.05);
    setTimeout(() => blip(1570, 1570, 0.18, 0.05), 60);
  },
  bump: () => blip(160, 110, 0.08, 0.07),
  break: () => blip(220, 60, 0.18, 0.08, 'sawtooth'),
  power: () => {
    [392, 494, 587, 784].forEach((f, i) => setTimeout(() => blip(f, f, 0.12, 0.06), i * 70));
  },
  grow: () => {
    [330, 392, 494, 659].forEach((f, i) => setTimeout(() => blip(f, f, 0.1, 0.06), i * 55));
  },
  hurt: () => blip(440, 110, 0.3, 0.07),
  die: () => {
    [523, 392, 330, 262, 196, 131].forEach((f, i) =>
      setTimeout(() => blip(f, f, 0.14, 0.07), i * 90),
    );
  },
  clear: () => {
    [392, 523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      setTimeout(() => blip(f, f, 0.16, 0.07), i * 110),
    );
  },
  pause: () => blip(880, 880, 0.08, 0.05),
  select: () => blip(660, 880, 0.08, 0.05),
  pipe: () => blip(420, 90, 0.4, 0.07),
  shoot: () => blip(900, 300, 0.08, 0.05, 'sawtooth'),
  boom: () => blip(150, 40, 0.3, 0.09, 'sawtooth'),
};

/**
 * Original background loop in A major, bouncy 2-channel writing:
 * square lead + triangle bass. Composed for this game.
 */
const LEAD: [number, number][] = [
  // [midi, sixteenths] 0 = rest
  [69, 2], [69, 1], [0, 1], [73, 2], [76, 2], [81, 3], [0, 1], [76, 2], [73, 2], [69, 2],
  [71, 2], [74, 2], [78, 2], [74, 1], [0, 1], [71, 2], [66, 2], [69, 4],
  [69, 2], [69, 1], [0, 1], [73, 2], [76, 2], [81, 3], [0, 1], [83, 2], [81, 2], [78, 2],
  [76, 2], [73, 2], [74, 1], [76, 1], [78, 2], [73, 2], [71, 2], [69, 4],
];
const BASS: [number, number][] = [
  [45, 2], [0, 2], [52, 2], [0, 2], [45, 2], [0, 2], [52, 2], [0, 2],
  [47, 2], [0, 2], [54, 2], [0, 2], [42, 2], [0, 2], [45, 4],
  [45, 2], [0, 2], [52, 2], [0, 2], [45, 2], [0, 2], [52, 2], [0, 2],
  [49, 2], [0, 2], [50, 2], [0, 2], [47, 2], [0, 2], [45, 4],
];

/** contrasting B section so the loop breathes instead of nagging */
const LEAD_B: [number, number][] = [
  [74, 2], [76, 2], [78, 3], [0, 1], [78, 2], [76, 2], [74, 2], [71, 2],
  [69, 2], [71, 2], [73, 2], [74, 2], [76, 4], [0, 4],
  [74, 2], [76, 2], [78, 3], [0, 1], [81, 2], [78, 2], [76, 2], [74, 2],
  [73, 2], [71, 2], [69, 1], [71, 1], [73, 2], [74, 2], [73, 2], [69, 4],
];
const BASS_B: [number, number][] = [
  [50, 2], [0, 2], [57, 2], [0, 2], [50, 2], [0, 2], [57, 2], [0, 2],
  [45, 2], [0, 2], [52, 2], [0, 2], [44, 2], [0, 2], [45, 4],
  [50, 2], [0, 2], [57, 2], [0, 2], [50, 2], [0, 2], [57, 2], [0, 2],
  [49, 2], [0, 2], [50, 2], [0, 2], [47, 2], [0, 2], [45, 4],
];

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const SIXTEENTH = 0.13;

function scheduleTrack(notes: [number, number][], type: OscillatorType, gain: number) {
  if (!ctx || !musicGain) return 0;
  let t = 0;
  for (const [midi, len] of notes) {
    const dur = len * SIXTEENTH;
    if (midi > 0) {
      const at = t;
      window.setTimeout(() => {
        if (isSoundEnabled()) blip(midiHz(midi), midiHz(midi), dur * 0.92, gain, type, musicGain!);
      }, at * 1000);
    }
    t += dur;
  }
  return t;
}

export function startMusic() {
  stopMusic();
  if (!ctx) return;
  let bar = 0;
  const play = () => {
    // A A B A form keeps it from nagging
    const useB = bar % 4 === 2;
    const len = scheduleTrack(useB ? LEAD_B : LEAD, 'square', 0.45);
    scheduleTrack(useB ? BASS_B : BASS, 'triangle', 0.65);
    bar++;
    musicTimer = window.setTimeout(play, len * 1000);
  };
  play();
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}
