import {
  T_BONUS,
  T_BRICK,
  T_FLAG,
  T_GROUND,
  T_PIPE_L,
  T_PIPE_R,
  T_PIPE_TL,
  T_PIPE_TR,
  T_POLE,
  T_SPIKE,
} from './sprites';

/**
 * Original level designs, built programmatically. Three worlds:
 * 1. Meadow Stroll: gentle teaching level
 * 2. Pipe Gardens: verticality, pipes, drifting rhythm
 * 3. Sky Steps: stair climbs, longer gaps, bravery test
 */

export const ROWS = 14;

export interface LevelData {
  name: string;
  cols: number;
  tiles: Uint8Array; // row-major ROWS x cols
  coins: { x: number; y: number }[];
  enemies: { x: number; y: number }[];
  /** bonus block contents: key = tile index, value = 'coin' | 'shroom' */
  bonus: Map<number, 'coin' | 'shroom'>;
  /** bricks that pay out several coins before turning to stone */
  brickCoins: Map<number, number>;
  /** invisible blocks revealed by a head-bump */
  hidden: Map<number, 'coin' | 'shroom'>;
  /** pipe columns you can enter with Down, value = return column */
  secretPipes: Map<number, number>;
  goalX: number;
}

class Builder {
  cols: number;
  tiles: Uint8Array;
  coins: { x: number; y: number }[] = [];
  enemies: { x: number; y: number }[] = [];
  bonus = new Map<number, 'coin' | 'shroom'>();
  brickCoins = new Map<number, number>();
  hidden = new Map<number, 'coin' | 'shroom'>();
  secretPipes = new Map<number, number>();
  goalX = 0;

  constructor(cols: number) {
    this.cols = cols;
    this.tiles = new Uint8Array(ROWS * cols);
  }

  set(x: number, y: number, t: number) {
    if (x < 0 || x >= this.cols || y < 0 || y >= ROWS) return;
    this.tiles[y * this.cols + x] = t;
  }

  /** solid ground from x0..x1 inclusive, top at row 12 */
  ground(x0: number, x1: number) {
    for (let x = x0; x <= x1; x++) {
      this.set(x, 12, T_GROUND);
      this.set(x, 13, T_GROUND);
    }
  }

  brickRow(x0: number, x1: number, y: number) {
    for (let x = x0; x <= x1; x++) this.set(x, y, T_BRICK);
  }

  /** a strip of spikes on the ground (row 11): a hurdle you must jump over */
  spikes(x0: number, x1: number) {
    for (let x = x0; x <= x1; x++) this.set(x, 11, T_SPIKE);
  }

  bonusBlock(x: number, y: number, contents: 'coin' | 'shroom') {
    this.set(x, y, T_BONUS);
    this.bonus.set(y * this.cols + x, contents);
  }

  coinBrick(x: number, y: number, count = 5) {
    this.set(x, y, T_BRICK);
    this.brickCoins.set(y * this.cols + x, count);
  }

  hiddenBlock(x: number, y: number, contents: 'coin' | 'shroom') {
    this.hidden.set(y * this.cols + x, contents);
  }

  secretPipe(x: number, returnX: number) {
    this.secretPipes.set(x, returnX);
    this.secretPipes.set(x + 1, returnX);
  }

  pipe(x: number, height: number) {
    const top = 12 - height;
    this.set(x, top, T_PIPE_TL);
    this.set(x + 1, top, T_PIPE_TR);
    for (let y = top + 1; y < 12; y++) {
      this.set(x, y, T_PIPE_L);
      this.set(x + 1, y, T_PIPE_R);
    }
  }

  /** ascending stair of ground blocks, base row 11 down to 12 */
  stairs(x: number, height: number, dir: 1 | -1) {
    for (let i = 0; i < height; i++) {
      const cx = x + i * dir;
      for (let y = 11 - i; y <= 11; y++) this.set(cx, y, T_GROUND);
    }
  }

  coinArc(x0: number, n: number, y: number) {
    for (let i = 0; i < n; i++) this.coins.push({ x: x0 + i, y });
  }

  enemy(x: number) {
    this.enemies.push({ x, y: 11 });
  }

  goal(x: number) {
    this.goalX = x;
    this.set(x, 4, T_FLAG);
    for (let y = 5; y < 12; y++) this.set(x, y, T_POLE);
    this.ground(x - 2, x + 6);
    // little victory fort
    for (let i = 0; i < 3; i++) this.brickRow(x + 3, x + 5 - i, 11 - i);
  }

  build(name: string): LevelData {
    return {
      name,
      cols: this.cols,
      tiles: this.tiles,
      coins: this.coins,
      enemies: this.enemies,
      bonus: this.bonus,
      brickCoins: this.brickCoins,
      hidden: this.hidden,
      secretPipes: this.secretPipes,
      goalX: this.goalX,
    };
  }
}

function level1(): LevelData {
  const b = new Builder(190);
  b.ground(0, 68);
  b.bonusBlock(18, 8, 'coin');
  b.brickRow(21, 22, 8);
  b.bonusBlock(23, 8, 'shroom');
  b.coinBrick(24, 8, 6);
  b.brickRow(25, 25, 8);
  b.enemy(26);
  b.hiddenBlock(30, 8, 'coin');
  b.pipe(34, 2);
  b.pipe(44, 3);
  b.secretPipe(44, 50);
  b.enemy(48);
  b.enemy(52);
  b.coinArc(57, 4, 7);
  b.spikes(62, 63); // first little hurdle to hop
  // first gap
  b.ground(72, 86);
  b.enemy(78);
  b.brickRow(80, 84, 8);
  b.coinArc(80, 5, 7);
  b.spikes(83, 84);
  // second gap
  b.ground(90, 118);
  b.bonusBlock(96, 8, 'coin');
  b.bonusBlock(99, 8, 'coin');
  b.bonusBlock(102, 8, 'shroom');
  b.enemy(104);
  b.enemy(108);
  b.pipe(112, 2);
  b.ground(122, 150);
  b.stairs(128, 4, 1);
  b.coinArc(133, 3, 6);
  b.stairs(140, 4, -1);
  b.enemy(145);
  b.ground(154, 189);
  b.stairs(160, 5, 1);
  b.goal(172);
  return b.build('MEADOW STROLL');
}

function level2(): LevelData {
  const b = new Builder(200);
  b.ground(0, 30);
  b.pipe(12, 2);
  b.pipe(20, 3);
  b.enemy(24);
  b.ground(34, 52);
  b.pipe(40, 4);
  b.enemy(46);
  b.coinArc(35, 4, 6);
  b.ground(56, 80);
  b.brickRow(60, 66, 8);
  b.bonusBlock(63, 8, 'shroom');
  b.coinBrick(65, 8, 8);
  b.enemy(64);
  b.enemy(70);
  b.hiddenBlock(68, 7, 'shroom');
  b.pipe(74, 3);
  b.secretPipe(74, 80);
  // floating islands over a long pit
  b.brickRow(84, 87, 9);
  b.coinArc(84, 4, 7);
  b.brickRow(91, 94, 7);
  b.brickRow(98, 101, 9);
  b.ground(104, 130);
  b.enemy(110);
  b.enemy(114);
  b.enemy(118);
  b.spikes(116, 117);
  b.bonusBlock(122, 8, 'coin');
  b.bonusBlock(124, 8, 'coin');
  b.ground(134, 160);
  b.pipe(140, 2);
  b.spikes(144, 146); // spike run between the pipes
  b.pipe(148, 4);
  b.pipe(156, 5);
  b.coinArc(150, 3, 5);
  b.ground(164, 199);
  b.stairs(170, 5, 1);
  b.goal(184);
  return b.build('PIPE GARDENS');
}

function level3(): LevelData {
  const b = new Builder(210);
  b.ground(0, 24);
  b.enemy(14);
  b.stairs(18, 3, 1);
  b.ground(28, 44);
  b.stairs(34, 4, 1);
  b.coinArc(36, 3, 5);
  b.spikes(40, 41);
  b.ground(48, 60);
  b.brickRow(52, 56, 8);
  b.bonusBlock(54, 8, 'shroom');
  b.enemy(55);
  // stepping stones
  b.brickRow(64, 65, 9);
  b.brickRow(69, 70, 7);
  b.brickRow(74, 75, 9);
  b.coinArc(69, 2, 5);
  b.ground(78, 104);
  b.enemy(84);
  b.enemy(88);
  b.enemy(92);
  b.coinBrick(86, 8, 6);
  b.hiddenBlock(90, 7, 'coin');
  b.pipe(96, 3);
  b.secretPipe(96, 102);
  b.spikes(100, 102);
  b.ground(108, 128);
  b.stairs(112, 5, 1);
  b.stairs(122, 5, -1);
  b.coinArc(116, 4, 4);
  b.ground(132, 146);
  b.bonusBlock(136, 8, 'coin');
  b.bonusBlock(138, 7, 'shroom');
  b.bonusBlock(140, 8, 'coin');
  b.enemy(142);
  // brave gap with one stone
  b.brickRow(150, 151, 9);
  b.ground(154, 209);
  b.spikes(158, 159);
  b.enemy(162);
  b.enemy(166);
  b.enemy(176);
  b.spikes(180, 181);
  b.stairs(170, 6, 1);
  b.goal(186);
  return b.build('SKY STEPS');
}

export const LEVELS: LevelData[] = [level1(), level2(), level3()];

/** Underground bonus vault reached through secret pipes. */
function bonusRoom(): LevelData {
  const b = new Builder(34);
  b.ground(0, 33);
  for (let x = 0; x < 34; x++) b.set(x, 1, 1); // ceiling
  for (let y = 2; y < 12; y++) {
    b.set(0, y, 1);
  }
  for (let y = 6; y <= 8; y++) {
    for (let x = 6; x <= 22; x++) b.coins.push({ x, y });
  }
  b.coinBrick(12, 4, 4);
  b.coinBrick(16, 4, 4);
  b.pipe(28, 3);
  b.goalX = -1;
  const d = b.build('SECRET VAULT');
  return d;
}

export const BONUS_ROOM: LevelData = bonusRoom();

