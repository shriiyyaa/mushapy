/**
 * Original pixel art, defined as character grids and baked to canvases.
 * Every sprite here is drawn from scratch for this game: a capybara hero,
 * round "snaffle" critters, teal pipes, orange flags. Nothing borrowed.
 */

export const TILE = 16;

type Palette = Record<string, string>;

function bake(rows: string[], pal: Palette, scale = 1): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === '.' || ch === ' ') continue;
      ctx.fillStyle = pal[ch] ?? '#ff00ff';
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

const shroomPal: Palette = {
  o: '#ff8c2e',
  r: '#d96a10',
  w: '#fff4e0',
  s: '#f4e0bc',
  d: '#3a2415',
};

// 16x16 power mushroom (orange cap, original colouring)
const SHROOM = [
  '.....oooooo.....',
  '...oooooooooo...',
  '..owwoooooowwo..',
  '.owwwoooooowwwo.',
  '.oooooowwoooooo.',
  'oooooowwwwoooooo',
  'oorrrrrrrrrrrroo',
  '.dssssssssssssd.',
  '.dssdssssssdssd.',
  '.dssdssssssdssd.',
  '..dssssssssssd..',
  '...dssssssssd...',
  '....dddddddd....',
  '................',
  '................',
  '................',
];

const tilePal: Palette = {
  g: '#3fae4a', // grass
  G: '#2c8a38',
  e: '#9a6b3a', // earth
  E: '#7c5226',
  k: '#1d130a',
  b: '#c0622e', // brick
  B: '#8f4117',
  y: '#ffc23e', // bonus block
  Y: '#d18f12',
  u: '#7c5e16',
  t: '#2bb3a3', // pipe teal
  T: '#157a6e',
  s: '#bcc4d4', // stone
  S: '#7d8698',
  n: '#aeb6c2', // spike steel
  N: '#5b6470',
};

const GROUND = [
  'gggggggggggggggg',
  'gGgGgGgGgGgGgGgG',
  'eeeeeeeeeeeeeeee',
  'eeEeeeEeeeEeeeEe',
  'eeeeeeeeeeeeeeee',
  'eEeeeEeeeEeeeEee',
  'eeeeeeeeeeeeeeee',
  'eeEeeeEeeeEeeeEe',
  'eeeeeeeeeeeeeeee',
  'eEeeeEeeeEeeeEee',
  'eeeeeeeeeeeeeeee',
  'eeEeeeEeeeEeeeEe',
  'eeeeeeeeeeeeeeee',
  'eEeeeEeeeEeeeEee',
  'eeeeeeeeeeeeeeee',
  'EeeeEeeeEeeeEeee',
];

const BRICK = [
  'bbbbbbbkbbbbbbbk',
  'bbbbbbbkbbbbbbbk',
  'bbbbbbbkbbbbbbbk',
  'kkkkkkkkkkkkkkkk',
  'bbbkbbbbbbbkbbbb',
  'bbbkbbbbbbbkbbbb',
  'bbbkbbbbbbbkbbbb',
  'kkkkkkkkkkkkkkkk',
  'bbbbbbbkbbbbbbbk',
  'bbbbbbbkbbbbbbbk',
  'bbbbbbbkbbbbbbbk',
  'kkkkkkkkkkkkkkkk',
  'bbbkbbbbbbbkbbbb',
  'bbbkbbbbbbbkbbbb',
  'bbbkbbbbbbbkbbbb',
  'BBBBBBBBBBBBBBBB',
];

// bonus block carries a capybara paw print, our own mark
const BONUS = [
  'yyyyyyyyyyyyyyyy',
  'yYYYYYYYYYYYYYYy',
  'yYyyyyyyyyyyyyYy',
  'yYyyuuyyyyuuyyYy',
  'yYyyuuyyyyuuyyYy',
  'yYyyyyyuuyyyyyYy',
  'yYyyyyyuuyyyyyYy',
  'yYyyuuuuuuuuyyYy',
  'yYyuuuuuuuuuuyYy',
  'yYyuuuuuuuuuuyYy',
  'yYyyuuuuuuuuyyYy',
  'yYyyyuuuuuuyyyYy',
  'yYyyyyyyyyyyyyYy',
  'yYyyyyyyyyyyyyYy',
  'yYYYYYYYYYYYYYYy',
  'yyyyyyyyyyyyyyyy',
];

const USED = [
  'ssssssssssssssss',
  'sSSSSSSSSSSSSSSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSssssssssssssSs',
  'sSSSSSSSSSSSSSSs',
  'ssssssssssssssss',
];

const PIPE_TL = [
  'tttttttttttttttt',
  'tTTTTTTTTTTTTTTT',
  'tttttttttttttttt',
  'tttttttttttttttt',
  'TTTTTTTTTTTTTTTT',
  '..tttttttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
  '..ttTTtttttttttt',
];

const PIPE_TR = [
  'tttttttttttttttt',
  'TTTTTTTTTTTTTTTt',
  'tttttttttttttttt',
  'tttttttttttttttt',
  'TTTTTTTTTTTTTTTT',
  'tttttttttttttt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
  'ttttttttttTTtt..',
];

const PIPE_L = PIPE_TL.slice(5).concat(PIPE_TL.slice(5)).slice(0, 16);
const PIPE_R = PIPE_TR.slice(5).concat(PIPE_TR.slice(5)).slice(0, 16);

const coinPal: Palette = {
  y: '#ffd34e',
  Y: '#d19a12',
  w: '#fff7dc',
};

const COIN = [
  '.....yyyyy......',
  '...yyyyyyyyy....',
  '..yyYYwwwYYyy...',
  '..yyYwwYYYYyy...',
  '.yyYYwwYYYYYyy..',
  '.yyYYwwYYYYYyy..',
  '.yyYYwwYYYYYyy..',
  '.yyYYwwYYYYYyy..',
  '.yyYYwwYYYYYyy..',
  '.yyYYwwYYYYYyy..',
  '..yyYwwYYYYyy...',
  '..yyYYwwwYYyy...',
  '...yyyyyyyyy....',
  '.....yyyyy......',
  '................',
  '................',
];

const flagPal: Palette = {
  p: '#cfd6e4',
  o: '#ff7a3c',
  O: '#d4541a',
  k: '#1d130a',
};

const FLAG_POLE = [
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
];

const FLAG_TOP = [
  '......oooo......',
  '....oooooooo....',
  '...ooooooooo....',
  '..ooooOOOoooo...',
  '..oooOOOOOooo...',
  '..ooooOOOoooo...',
  '...ooooooooo....',
  '....oooooooo....',
  '......oooo......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
  '.......pp.......',
];

export interface SpriteSet {
  shroom: HTMLCanvasElement;
  coin: HTMLCanvasElement;
  tiles: Record<number, HTMLCanvasElement>;
}

/** tile ids */
const SPIKE = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.NN..NN..NN..NN.',
  '.NN..NN..NN..NN.',
  'NNNNNNNNNNNNNNNN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NnnNNnnNNnnNNnnN',
  'NNNNNNNNNNNNNNNN',
];

export const T_EMPTY = 0;
export const T_GROUND = 1;
export const T_BRICK = 2;
export const T_BONUS = 3;
export const T_USED = 4;
export const T_PIPE_TL = 5;
export const T_PIPE_TR = 6;
export const T_PIPE_L = 7;
export const T_PIPE_R = 8;
export const T_POLE = 9;
export const T_FLAG = 10;
export const T_SPIKE = 11;

export function bakeSprites(): SpriteSet {
  return {
    shroom: bake(SHROOM, shroomPal),
    coin: bake(COIN, coinPal),
    tiles: {
      [T_GROUND]: bake(GROUND, tilePal),
      [T_BRICK]: bake(BRICK, tilePal),
      [T_BONUS]: bake(BONUS, tilePal),
      [T_USED]: bake(USED, tilePal),
      [T_PIPE_TL]: bake(PIPE_TL, tilePal),
      [T_PIPE_TR]: bake(PIPE_TR, tilePal),
      [T_PIPE_L]: bake(PIPE_L, tilePal),
      [T_PIPE_R]: bake(PIPE_R, tilePal),
      [T_POLE]: bake(FLAG_POLE, flagPal),
      [T_FLAG]: bake(FLAG_TOP, flagPal),
      [T_SPIKE]: bake(SPIKE, tilePal),
    },
  };
}
