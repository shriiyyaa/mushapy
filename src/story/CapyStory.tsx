import { useEffect, useRef, useState } from 'react';

/**
 * CAPY & MUSHY: a tiny anthology starring one anxious, orange-loving capybara
 * and one gentle, glowing mushroom. Pick a mood after you begin:
 *   romcom  - they fall in love, with real ups and downs
 *   happy   - one perfect, unhurried, golden day
 *   sad     - a tender goodbye, and a promise of spring
 *   horror  - lost in a cozy-spooky wood, but never alone
 * One-way stories, dark and warm, with a guaranteed soft landing.
 */

type Expr = 'blank' | 'afraid' | 'soft' | 'ache' | 'gaze';
type SceneT =
  | 'room'
  | 'corridor'
  | 'court'
  | 'park'
  | 'rain'
  | 'cafe'
  | 'dawn'
  | 'meadow'
  | 'sea'
  | 'wood'
  | 'stars'
  | 'autumn'
  | 'cottage'
  | 'rome';

interface Actor {
  x: number;
  y: number;
  tx: number;
  ty: number;
  expr: Expr;
  vis: number;
  tvis: number;
}

// setup() talks to the scene through this small api, so stories can live at
// module scope while the actors/effects stay inside the canvas effect
interface SetupAPI {
  capy: (tx: number, ty: number, expr: Expr, vis?: number) => void;
  mush: (tx: number, ty: number, expr: Expr, vis?: number) => void;
  warmth: (n: number) => void;
  ember: (x: number, y: number, n?: number) => void;
  kiss: () => void;
  orange: () => void;
  sink: () => void;
  sprout: () => void;
}

interface Node {
  text: string;
  scene: SceneT;
  setup: (a: SetupAPI) => void;
  next?: string;
  ending?: string;
}

interface StoryDef {
  start: string;
  nodes: Record<string, Node>;
}

interface StoryMeta {
  id: string;
  genre: string;
  title: string;
  tagline: string;
  accent: string;
  icon: string;
}

interface Saved {
  named: boolean;
  names: { a: string; b: string };
  story: string;
  node: string;
  theme: 'dark' | 'light';
  done: string[];
}

const KEY = 'capy-anthology-v3';
const DEF = { a: 'Capy', b: 'Mushy' };

// cards on the picker screen (order = display order)
const STORY_META: StoryMeta[] = [
  { id: 'comedy', genre: 'comedy', title: 'Quite by Accident', tagline: 'how they met (a small catastrophe)', accent: '#6bd0a8', icon: '☺' },
  { id: 'romcom', genre: 'romcom', title: 'Sweet on You', tagline: 'falling, with all the fear that takes', accent: '#ff9f4a', icon: '♥' },
  { id: 'happy', genre: 'feel-good', title: 'The Best Day', tagline: 'the golden days they earned', accent: '#ffd24a', icon: '☀' },
  { id: 'sad', genre: 'bittersweet', title: 'The Last Warm Day', tagline: 'the winter that tore them apart', accent: '#7fae8a', icon: '❄' },
  { id: 'horror', genre: 'cozy-spooky', title: 'Through the Dark', tagline: 'the dark he crossed to find her', accent: '#9b86c4', icon: '☾' },
  { id: 'rome', genre: 'the wedding', title: 'Forever, in Rome', tagline: 'the vow, under a gold Roman sky', accent: '#e8643c', icon: '∞' },
];

// gentle ambient music mood per chapter (root frequency, major/minor, note spacing)
interface Mood { root: number; major: boolean; tempo: number; }
const MOODS: Record<string, Mood> = {
  comedy: { root: 392.0, major: true, tempo: 1.15 },
  romcom: { root: 349.23, major: true, tempo: 1.6 },
  happy: { root: 523.25, major: true, tempo: 1.3 },
  sad: { root: 293.66, major: false, tempo: 2.3 },
  horror: { root: 261.63, major: false, tempo: 2.5 },
  rome: { root: 392.0, major: true, tempo: 1.7 },
};

// a gentle tone veil that returns melancholy / dread to the heavier chapters
// (the happy chapters stay pure pastel with no veil)
const TONE: Record<string, string> = {
  sad: 'rgba(64, 78, 126, 0.26)',
  horror: 'rgba(26, 34, 64, 0.4)',
};

// =====================================================================
//  THE STORIES  ({A} = capybara, {B} = mushroom)
// =====================================================================
const STORIES: Record<string, StoryDef> = {
  // ---- CHAPTER 1, COMEDY: the disastrous meet-cute ----
  comedy: {
    start: 'm1',
    nodes: {
      m1: {
        scene: 'cafe',
        text: 'Before any of it, before the oranges and the rain and the long cold winter and the wedding nobody saw coming, there was a cafe, and an ordinary Tuesday, and a capybara who had never once been in love and was about to be catastrophically bad at it. {A} looked up, and there, glowing faintly over a cup of cocoa, sat the most beautiful mushroom {A} had ever seen.',
        setup: (a) => { a.capy(0.42, 0.66, 'gaze'); a.mush(0.64, 0.66, 'soft', 1); a.warmth(0.5); },
        next: 'm2',
      },
      m2: {
        scene: 'cafe',
        text: 'Naturally, {A} panicked. {A} rose to leave with dignity, and instead produced an enormous "HIC." The cafe went quiet. The mushroom looked over. {A} hiccuped again, sending a spoon, a menu, and most of {A}’s composure clattering to the floor.',
        setup: (a) => { a.capy(0.44, 0.66, 'afraid'); a.mush(0.62, 0.66, 'gaze', 1); a.warmth(0.5); },
        next: 'm3',
      },
      m3: {
        scene: 'cafe',
        text: 'The mushroom, whose name was {B}, came over (a catastrophe) and offered to help (a disaster). "Hold your breath," {B} said kindly. {A} held it so long, so eagerly, that {A} turned a delicate shade of blue and had to be fanned with the menu. "hic," said {A}, by way of thank you.',
        setup: (a) => { a.capy(0.45, 0.66, 'afraid'); a.mush(0.57, 0.66, 'soft', 1); a.warmth(0.55); },
        next: 'm4',
      },
      m4: {
        scene: 'cafe',
        text: 'Cure two: {B} tried to scare them, springing up with a tiny glowing "boo." It was the least frightening thing {A} had ever seen and, somehow, the most charming. {A} laughed, hiccuped, then laughed at the hiccup. {B} laughed too. The cocoa went cold, entirely ignored.',
        setup: (a) => { a.capy(0.46, 0.66, 'soft'); a.mush(0.56, 0.66, 'gaze', 1); a.warmth(0.65); a.ember(0.5, 0.56, 5); },
        next: 'm5',
      },
      m5: {
        scene: 'cafe',
        text: 'Cure three never arrived, because by then neither of them was really trying to cure anything. They just talked, for hours, the hiccups providing punctuation, until the cafe dimmed to a single candle and {A} realised, with a jolt far bigger than any hiccup, that {A} did not want this evening to end.',
        setup: (a) => { a.capy(0.46, 0.66, 'soft'); a.mush(0.55, 0.66, 'soft', 1); a.warmth(0.8); a.ember(0.5, 0.55, 7); },
        next: 'm6',
      },
      m6: {
        scene: 'cafe',
        text: '"Same time tomorrow?" asked {B}, far too casually. "hic," said {A}, which they both decided meant yes. And that, against every law of dignity, is how it began: not with a kiss, not with a poem, but with the worst case of hiccups in the recorded history of the cafe.',
        setup: (a) => { a.capy(0.46, 0.66, 'soft'); a.mush(0.55, 0.66, 'soft', 1); a.warmth(0.9); a.ember(0.5, 0.55, 10); },
        ending: 'and so it began ☺',
      },
    },
  },

  // ---- CHAPTER 2, ROMCOM: falling in love, with genuine ups and downs ----
  romcom: {
    start: 'p1',
    nodes: {
      p1: {
        scene: 'room',
        text: '{A} the capybara could not sleep, and for once it was not the usual worrying. It was the mushroom. The one from the cafe, the sole witness to the Great Hiccup Catastrophe, who had laughed with {A} and never once at {A}, and had since refused, politely, to leave {A}’s head.',
        setup: (a) => { a.capy(0.44, 0.66, 'gaze'); a.mush(0.7, 0.66, 'soft', 0); a.warmth(0.2); },
        next: 'p2',
      },
      p2: {
        scene: 'room',
        text: 'Beside the bed sat last night’s orange soda, gone flat, and {A}’s nerve in roughly the same state. So {A} did the bravest thing in years: typed a message, deleted it, typed it again, and sent one small word before the panic could win. "walk?"',
        setup: (a) => { a.capy(0.44, 0.66, 'soft'); a.mush(0.7, 0.66, 'soft', 0); a.warmth(0.2); },
        next: 'mt',
      },
      mt: {
        scene: 'park',
        text: '"yes!! i thought you’d never ask," {B} wrote back, and {A} read it eleven times. So there they were at dusk, walking the park where the wild mushrooms grow tall as streetlamps, {A}’s heart doing something distinctly athletic.',
        setup: (a) => { a.capy(0.44, 0.67, 'gaze'); a.mush(0.58, 0.67, 'soft', 1); a.warmth(0.5); },
        next: 'doubt',
      },
      doubt: {
        scene: 'park',
        text: '{A} had brought a gift and kept it hidden, suddenly certain of the truth: {A} was, after all, just a nervous capybara, standing in front of a mushroom who was far, far out of {A}’s league.',
        setup: (a) => { a.capy(0.44, 0.67, 'afraid'); a.mush(0.58, 0.67, 'soft', 1); a.warmth(0.45); },
        next: 'orange',
      },
      orange: {
        scene: 'park',
        text: 'But {B} bumped {A}’s shoulder and said, "you’re doing the worried face again," so {A} gave up and held out the gift. It was, of course, an orange. {B} gasped, a tiny delighted gasp, and every worry {A} owned quietly set down its bags.',
        setup: (a) => { a.capy(0.45, 0.67, 'soft'); a.mush(0.57, 0.67, 'gaze', 1); a.warmth(0.8); a.ember(0.51, 0.57, 7); a.orange(); },
        next: 'hands',
      },
      hands: {
        scene: 'park',
        text: 'They walked on, and somewhere between the orange and the next streetlamp their hands found each other. Neither mentioned it. Some good things are too good to risk out loud. Then, softly, it began to rain.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.85); a.ember(0.5, 0.56, 6); },
        next: 'umbrella',
      },
      umbrella: {
        scene: 'rain',
        text: 'One umbrella, which {A} held mostly over {B}. There was a thing {A} wanted to say, a whole-heart thing, and {A} thought: is it better to speak, or to keep walking. {A} said "nice rain." Smooth.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.7); },
        next: 'wobble',
      },
      wobble: {
        scene: 'rain',
        text: 'And then the fear won, the way it always had. "You should be with someone braver," {A} blurted, letting go of {B}’s paw, looking hard at a puddle. "Someone less... this." The rain filled the quiet where an answer should go.',
        setup: (a) => { a.capy(0.42, 0.67, 'ache'); a.mush(0.6, 0.67, 'ache', 1); a.warmth(0.25); },
        next: 'repair',
      },
      repair: {
        scene: 'rain',
        text: '{B} did not leave. {B} stepped back under {A}’s chin, took the dropped paw, and held it. "I’m not here for someone braver," {B} said, soft and certain. "I’m here for you, worried face and all." Something in {A}’s chest cracked gently open.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.8); a.ember(0.5, 0.56, 6); },
        next: 'ready',
      },
      ready: {
        scene: 'rain',
        text: 'Foreheads nearly touching, the rain a soft grey curtain drawn around just the two of them. "Whenever you’re ready," {B} whispered. And {A} believed, for the very first time, that ready might really come.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.9); a.ember(0.5, 0.56, 6); },
        next: 'cafe',
      },
      cafe: {
        scene: 'cafe',
        text: 'Later, the little cafe, the one with the duck who draws a heart on every cup, emptied down to a single warm candle. {A} took the breath that had been waiting {A}’s whole life.',
        setup: (a) => { a.capy(0.44, 0.66, 'gaze'); a.mush(0.58, 0.66, 'soft', 1); a.warmth(0.7); },
        next: 'confess',
      },
      confess: {
        scene: 'cafe',
        text: '"{B}," said {A}, and this time {A} did not stop, "you are the orange to my soda, the cap to my crooked little stem. I have been sweet on you since Tuesday, and I am, completely and on purpose, yours." {B}’s glow went soft and bright at once.',
        setup: (a) => { a.capy(0.46, 0.68, 'soft'); a.mush(0.55, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.55, 10); },
        next: 'end',
      },
      end: {
        scene: 'dawn',
        text: '{B} did not answer in words. {B} just leaned in, cap against {A}’s cheek, glowing like a small kept sun. Morning found them by the window, sharing oranges and easy quiet, two soft creatures who had, against all of {A}’s expert worrying, found each other and decided to stay.',
        setup: (a) => { a.capy(0.46, 0.68, 'soft'); a.mush(0.54, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.54, 12); a.kiss(); },
        ending: 'the end ♥',
      },
    },
  },

  // ---- CHAPTER 3, HAPPY: the golden days they earned together ----
  happy: {
    start: 'h1',
    nodes: {
      h1: {
        scene: 'meadow',
        text: 'After the rain, after the worried face and the whole-heart thing finally said out loud, they were an "us", and the days turned to gold. Some mornings arrived already perfect: {A} the capybara woke to {B} the mushroom at the window, glowing like a small sun, holding two oranges and one very important announcement: "today," {B} said, "we do nothing useful whatsoever."',
        setup: (a) => { a.capy(0.45, 0.67, 'soft'); a.mush(0.57, 0.67, 'soft', 1); a.warmth(0.8); a.ember(0.5, 0.56, 6); },
        next: 'h2',
      },
      h2: {
        scene: 'meadow',
        text: 'So they walked into a meadow so green it looked invented, and lay in it, and named the clouds. {A} found a duck. {B} found a snail and introduced it, formally, to the duck. The duck was unmoved. {A} laughed until {A}’s sides ached.',
        setup: (a) => { a.capy(0.44, 0.67, 'soft'); a.mush(0.58, 0.67, 'soft', 1); a.warmth(0.85); },
        next: 'h3',
      },
      h3: {
        scene: 'sea',
        text: 'By afternoon they reached the sea and waded into the shallows, where {B}’s glow turned the spray faintly gold. {A}, who is built entirely for warm water, declared it the finest moment in recorded history. Then found a better one, five minutes later.',
        setup: (a) => { a.capy(0.45, 0.67, 'soft'); a.mush(0.57, 0.67, 'soft', 1); a.warmth(0.8); a.ember(0.5, 0.56, 5); },
        next: 'h4',
      },
      h4: {
        scene: 'sea',
        text: 'They shared the oranges on a warm flat rock, sticky-pawed and saying nothing, because nothing needed saying. "I’m so happy I could pop," said {B}. "Please don’t," said {A}, "I’ve grown rather attached."',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.9); a.ember(0.5, 0.56, 7); },
        next: 'h5',
      },
      h5: {
        scene: 'stars',
        text: 'Night came soft and enormous. They lay back and the whole sky switched itself on, star by patient star. {B} glowed quietly along with it, as if politely joining in.',
        setup: (a) => { a.capy(0.46, 0.67, 'gaze'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.85); a.ember(0.5, 0.55, 6); },
        next: 'h6',
      },
      h6: {
        scene: 'stars',
        text: '"Best day," {A} murmured. "Best day," {B} agreed. And the lovely secret of it, the one {A} finally understood, was that they could simply have another tomorrow. And would.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.95); a.ember(0.5, 0.55, 8); },
        next: 'hend',
      },
      hend: {
        scene: 'dawn',
        text: 'And they did, again and again, an unhurried little life stitched together out of meadows and oranges and ordinary golden afternoons. Nothing dramatic ever happened to them at all. It was the happiest story anyone in the meadow had ever heard.',
        setup: (a) => { a.capy(0.46, 0.68, 'soft'); a.mush(0.54, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.54, 12); },
        ending: 'the end ☀',
      },
    },
  },

  // ---- CHAPTER 4, SAD: the winter that pulled them apart ----
  sad: {
    start: 's1',
    nodes: {
      s1: {
        scene: 'autumn',
        text: 'The golden days, it turned out, were a season and not a forever. The wood went gold and amber overnight, the way it does when summer decides, quietly, that it is finished, and {A} the capybara felt the change before {B} said a word. {B} had been glowing a little dimmer for days.',
        setup: (a) => { a.capy(0.44, 0.67, 'soft'); a.mush(0.58, 0.67, 'soft', 1); a.warmth(0.5); },
        next: 's2',
      },
      s2: {
        scene: 'autumn',
        text: '"Mushrooms sleep through the cold," {B} said gently, as if explaining rain to someone who had simply never seen it. "I have to go under soon, {A}. Until spring." {A}, who had been quietly hoping the seasons might make an exception just this once, said nothing at all.',
        setup: (a) => { a.capy(0.44, 0.67, 'ache'); a.mush(0.58, 0.67, 'soft', 1); a.warmth(0.4); },
        next: 's3',
      },
      s3: {
        scene: 'autumn',
        text: 'They spent the last warm day doing all the ordinary things, slowly, the way you hold something you know you must set down. {A} kept trying to memorise {B}: the glow, the lean, the small certain voice. As if love could be packed away for winter.',
        setup: (a) => { a.capy(0.45, 0.67, 'ache'); a.mush(0.55, 0.67, 'ache', 1); a.warmth(0.35); },
        next: 's4',
      },
      s4: {
        scene: 'sea',
        text: 'At the shore {B} pressed an orange into {A}’s paws. "So you remember the colour of warm," {B} said. "Spring is not very far. It only feels far." {A} held the orange like it was the whole of summer, because, in a way, it was.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.55); a.ember(0.5, 0.56, 6); a.orange(); },
        next: 'sM',
      },
      sM: {
        scene: 'sea',
        text: 'Here is what {B} never said aloud, because saying it would have undone them both. She was not afraid of the long sleep; she had slept through a dozen winters before this one. She was only afraid that {A} would think she had chosen to leave. So she decided to go under bravely, on purpose, holding the shape of {A}’s worried face the way {A} held the orange, the one warm thing to carry down into the cold. And on that last evening she glowed as bright as she possibly could, so that {A} would have a little of her light to keep, long after the ground above her went quiet.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'soft', 1); a.warmth(0.5); a.ember(0.55, 0.55, 7); },
        next: 's5',
      },
      s5: {
        scene: 'stars',
        text: '{B} grew quiet, and dim, and soft, and finally still, tucked into the dark earth beneath the stars. {A} sat with the last small fading glow a long while, and was not, in the end, sad in the way {A} had feared. {A} was simply, enormously, full of having known {B}.',
        setup: (a) => { a.capy(0.46, 0.67, 'ache'); a.mush(0.55, 0.67, 'soft', 0.55); a.warmth(0.4); a.ember(0.55, 0.6, 4); a.sink(); },
        next: 'send',
      },
      send: {
        scene: 'stars',
        text: 'And so the waiting began. {A} returned to the quiet spot every single day of that long grey winter, through frost and through snow, and spoke to the cold ground as if {B} could somehow hear. "Spring is not very far," {A} would say, giving {B}’s own words back to the dark. "It only feels far." It felt very far indeed.',
        setup: (a) => { a.capy(0.5, 0.68, 'ache'); a.mush(0.5, 0.68, 'soft', 0); a.warmth(0.3); },
        ending: 'the long wait ❄',
      },
    },
  },

  // ---- CHAPTER 5, HORROR: the dark wood Capy crossed to find her ----
  horror: {
    start: 'x1',
    nodes: {
      x1: {
        scene: 'wood',
        text: 'The long wait was breaking {A} by inches. Winter would not end, and {A} could not sit by that cold ground one more grey morning. So {A} did the bravest, most foolish thing a capybara has ever done: walked into the wood to find the hollow where {B} slept, to be there, glowing or not, on the morning she woke. The wood folded shut behind {A}, dark and patient.',
        setup: (a) => { a.capy(0.5, 0.67, 'afraid'); a.mush(0.5, 0.67, 'soft', 0); a.warmth(0.25); },
        next: 'x2',
      },
      x2: {
        scene: 'wood',
        text: 'Alone, this time. No little lamp, no steady glow at {A}’s side, only the cold and the memory of {B}’s light to steer by. "I am coming," {A} told the dark, in a voice far braver than {A} felt. The dark, unbothered, said nothing back at all.',
        setup: (a) => { a.capy(0.5, 0.67, 'afraid'); a.mush(0.5, 0.67, 'soft', 0); a.warmth(0.2); },
        next: 'x3',
      },
      x3: {
        scene: 'wood',
        text: 'But {A} was not as alone as the wood wanted {A} to believe. Here and there beneath the frost slept other mushrooms, half-buried, dim as cooling coals. And as {A} passed, whispering {B}’s name into the cold, they stirred, and glowed, one and then another and then a hundred, a hushed little chain of lights laid carefully through the dark. A wood full of sleeping mushrooms knows, better than anyone alive, what it means when somebody crosses the whole night for one of their own.',
        setup: (a) => { a.capy(0.5, 0.67, 'soft'); a.mush(0.5, 0.67, 'soft', 0); a.warmth(0.4); a.ember(0.26, 0.62, 3); a.ember(0.7, 0.61, 3); a.ember(0.5, 0.6, 3); },
        next: 'x4',
      },
      x4: {
        scene: 'stars',
        text: 'So {A} kept walking, straight through every trick the wood had: the whispers, the wrong turns, the cold breath on the neck. {A} thought of {B}’s gasp at an orange, of {B}’s patient glow in the rain, and pressed on, because the only thing {A} feared more than the dark was a spring without {B} in it.',
        setup: (a) => { a.capy(0.5, 0.67, 'soft'); a.mush(0.5, 0.67, 'soft', 0); a.warmth(0.5); a.ember(0.5, 0.55, 6); },
        next: 'x5',
      },
      x5: {
        scene: 'wood',
        text: 'And then, in a still and quiet hollow, a small pale shape: dim, sleeping, and unmistakably {B}. {A} sank down beside her in the dark, took her small cold hand, and settled in to wait. "Take all the time you need," {A} whispered. "I found you. I will be right here."',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.56, 0.67, 'soft', 0.5); a.warmth(0.55); a.ember(0.53, 0.58, 5); },
        next: 'xend',
      },
      xend: {
        scene: 'meadow',
        text: 'Winter passed, the way even the longest winters do. And one bright, stubborn morning {B} stirred, and glowed, and woke to find {A} still there, fast asleep, paw in cap, having crossed the entire dark wood simply to keep a promise. Some creatures will suffer the whole cold world just to be the one who is waiting when you wake. {A} was hers.',
        setup: (a) => { a.capy(0.46, 0.68, 'soft'); a.mush(0.54, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.54, 14); a.sprout(); },
        ending: 'reunited ♥',
      },
    },
  },

  // ---- CHAPTER 6, THE WEDDING: forever, in Rome ----
  rome: {
    start: 'r1',
    nodes: {
      r1: {
        scene: 'rome',
        text: 'A year after the dark wood, when the fear was long behind them and the orange soda had become a story they told at parties, {A} did one last brave thing. {A} took {B} to Rome, to a small terrace above a city the colour of warm bread, and knelt, with great ceremony and one badly knocking knee, on the cobblestones.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.56, 0.67, 'gaze', 1); a.warmth(0.9); a.ember(0.5, 0.56, 7); },
        next: 'r2',
      },
      r2: {
        scene: 'rome',
        text: 'There were no hiccups this time, though {A} half hoped for one, for old times’ sake. There was only the evening, and the bells, and {B} glowing brighter than the whole gold skyline, and a small velvet box with no ring inside, because {A} had panicked and bought, instead, the only thing that had ever truly made sense between them. An orange.',
        setup: (a) => { a.capy(0.46, 0.67, 'soft'); a.mush(0.55, 0.67, 'gaze', 1); a.warmth(0.95); a.ember(0.5, 0.56, 8); },
        next: 'r3',
      },
      r3: {
        scene: 'rome',
        text: '"{B}," said {A}. "The first time, in that cafe, I loved you and had no word for it. I have one now. It is this: I will walk into any dark you ever have to go into, and I will be sitting on the far side of it, an orange in hand, looking like a complete fool, on the morning you come back. Marry me. Let me keep being the one who waits."',
        setup: (a) => { a.capy(0.46, 0.68, 'soft'); a.mush(0.55, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.55, 10); },
        next: 'r4',
      },
      r4: {
        scene: 'rome',
        text: '{B} did not say yes. {B} said "obviously," which was so completely {B} that {A} laughed, then cried, then hiccuped, once, enormous, perfectly on cue. "there it is," said {B}, delighted beyond words, and kissed the worried face before it could find one single thing to worry about.',
        setup: (a) => { a.capy(0.46, 0.68, 'gaze'); a.mush(0.55, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.55, 10); a.kiss(); },
        next: 'r5',
      },
      r5: {
        scene: 'rome',
        text: 'They married a week later in a little piazza, under a sky going pink to gold, a duck of all creatures scattering petals, the old fountains keeping time. A capybara and a mushroom, the unlikeliest two, who had hiccuped and fallen and glowed and grieved and walked through the dark, and arrived, at last, exactly here.',
        setup: (a) => { a.capy(0.47, 0.68, 'soft'); a.mush(0.54, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.54, 14); },
        next: 'rend',
      },
      rend: {
        scene: 'rome',
        text: 'They were married. They were ridiculous. They were, after every single thing, each other’s. And every winter that came after, when the cold returned and {B} had to go down into the dark again, she went without fear. She had learned the one thing no winter could ever take from her: that whatever she had to cross to come back, {A} would be waiting on the far side of it, an orange in hand, watching the cold ground for the first small light of her.',
        setup: (a) => { a.capy(0.47, 0.68, 'soft'); a.mush(0.54, 0.68, 'soft', 1); a.warmth(1); a.ember(0.5, 0.54, 16); a.kiss(); },
        ending: 'ti amo, sempre ♥',
      },
    },
  },
};

const load = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '');
    if (s && s.names) {
      return {
        named: !!s.named,
        names: { a: s.names.a || DEF.a, b: s.names.b || DEF.b },
        story: typeof s.story === 'string' ? s.story : 'romcom',
        node: typeof s.node === 'string' ? s.node : 'p1',
        theme: s.theme === 'light' ? 'light' : 'dark',
        done: Array.isArray(s.done) ? s.done : [],
      };
    }
  } catch {
    /* fresh */
  }
  return { named: false, names: { ...DEF }, story: 'romcom', node: 'p1', theme: 'dark', done: [] };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function CapyStory({ onWorlds }: { onWorlds: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const saved = useRef<Saved>(load());

  const [phase, setPhase] = useState<'home' | 'select' | 'play'>('home');
  const [nameA, setNameA] = useState(saved.current.names.a);
  const [nameB, setNameB] = useState(saved.current.names.b);
  const [line, setLine] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [endingTitle, setEndingTitle] = useState('');
  const [reserveH, setReserveH] = useState(220);
  const [stepIdx, setStepIdx] = useState(0);
  const [total, setTotal] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  const [storyId, setStoryId] = useState('');
  const [doneList, setDoneList] = useState<string[]>(saved.current.done);
  const musicMoodRef = useRef<Mood>(MOODS.romcom);
  musicMoodRef.current = MOODS[storyId] || MOODS.romcom;
  const chapterRef = useRef('');
  chapterRef.current = storyId;
  const endingRef = useRef(false);
  endingRef.current = !!endingTitle;
  const audioStartRef = useRef<() => void>(() => {});

  const namesRef = useRef(saved.current.names);
  const orderRef = useRef<string[]>([]);
  const backRef = useRef<() => void>(() => {});
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const revealedRef = useRef(false);
  revealedRef.current = revealed;

  const advanceRef = useRef<() => void>(() => {});
  const goToRef = useRef<(id: string) => void>(() => {});
  const selectStoryRef = useRef<(id: string) => void>(() => {});
  const currentStartRef = useRef('p1');
  const nodesRef = useRef<Record<string, Node>>({});
  const nodeIdRef = useRef('p1');

  const persist = () => {
    saved.current.node = nodeIdRef.current;
    try {
      localStorage.setItem(KEY, JSON.stringify(saved.current));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const tmpl = (t: string) => t.replace(/\{A\}/g, namesRef.current.a).replace(/\{B\}/g, namesRef.current.b);

    const S = {
      capy: { x: 0.44, y: 0.66, tx: 0.44, ty: 0.66, expr: 'blank', vis: 1, tvis: 1 } as Actor,
      mush: { x: 0.66, y: 0.66, tx: 0.66, ty: 0.66, expr: 'soft', vis: 0, tvis: 0 } as Actor,
      fx: [] as { x: number; y: number; vy: number; t: number; life: number }[],
      amb: [] as { x: number; y: number; ph: number; sp: number; sz: number }[],
      hearts: [] as { x: number; y: number; vy: number; t: number; life: number; sz: number }[],
      sparks: [] as { x: number; y: number; vx: number; vy: number; t: number; life: number; sz: number }[],
      kissSpark: false,
      frame: 0,
      nf: 0,
      scene: 'room' as SceneT,
      warmth: 0,
      tWarmth: 0,
      pop: 0,
      kiss: 0,
      kissA: 0,
      orange: 0,
      bury: 0,
      buryT: 0,
      lift: 0,
    };

    const set = (a: Actor, tx: number, ty: number, expr: Expr, tvis = 1) => {
      a.tx = tx;
      a.ty = ty;
      a.expr = expr;
      a.tvis = tvis;
    };
    const ember = (x: number, y: number, n = 5) => {
      for (let i = 0; i < n; i++)
        S.fx.push({ x: x + (Math.random() - 0.5) * 0.04, y, vy: -0.0016 - Math.random() * 0.0016, t: 0, life: 90 + Math.random() * 40 });
    };

    const api: SetupAPI = {
      capy: (tx, ty, expr, vis = 1) => set(S.capy, tx, ty, expr, vis),
      mush: (tx, ty, expr, vis = 1) => set(S.mush, tx, ty, expr, vis),
      warmth: (n) => { S.tWarmth = n; },
      ember,
      kiss: () => { S.kiss = 1; },
      orange: () => { S.orange = 1; },
      sink: () => { S.buryT = 1; }, // Mushy withers down into the earth for winter
      sprout: () => { S.bury = 1; S.buryT = 0; }, // ...and pushes back up in spring
    };

    const buildOrder = (nodes: Record<string, Node>, start: string) => {
      const order: string[] = [];
      let cur = start;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        order.push(cur);
        seen.add(cur);
        const node = nodes[cur];
        cur = node && node.next && !node.ending ? node.next : '';
      }
      return order;
    };

    const goTo = (id: string) => {
      const node = nodesRef.current[id];
      if (!node) return;
      nodeIdRef.current = id;
      setStepIdx(orderRef.current.indexOf(id));
      S.scene = node.scene;
      S.kiss = 0; // clear any kiss; the node's setup re-arms it if needed
      S.kissSpark = false;
      S.orange = 0;
      S.buryT = 0; // un-bury Mushy unless this node re-arms sink/sprout (fixes Back)
      node.setup(api);
      S.pop = 1; // a little bounce of life each time a new line arrives
      persist();
      setEndingTitle(node.ending || '');
      setLine(tmpl(node.text));
      if (node.ending && !saved.current.done.includes(saved.current.story)) {
        saved.current.done = [...saved.current.done, saved.current.story];
        setDoneList(saved.current.done);
        persist();
      }
    };
    goToRef.current = goTo;

    const selectStory = (id: string) => {
      const story = STORIES[id];
      if (!story) return;
      nodesRef.current = story.nodes;
      currentStartRef.current = story.start;
      const order = buildOrder(story.nodes, story.start);
      orderRef.current = order;
      setTotal(order.length);
      saved.current.story = id;
      // reset both actors so a previous story's pose never bleeds through
      S.capy.vis = 1;
      S.mush.vis = 0;
      S.warmth = 0;
      S.fx.length = 0;
      S.bury = 0;
      S.buryT = 0;
      goTo(story.start);
    };
    selectStoryRef.current = selectStory;

    backRef.current = () => {
      const order = orderRef.current;
      const i = order.indexOf(nodeIdRef.current);
      if (i > 0) goTo(order[i - 1]);
    };

    const advance = () => {
      const node = nodesRef.current[nodeIdRef.current];
      if (!node) return;
      // at an ending we stop and let the on-screen buttons drive navigation,
      // so an accidental tap never restarts the chapter
      if (node.ending) return;
      if (node.next) goTo(node.next);
    };
    advanceRef.current = advance;

    // ---- canvas ----
    const canvas = canvasRef.current!;
    const g = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0;
    let H = 0;
    // the ground behind the text sits 16px taller than the tallest box, and
    // the characters stand on top of it, so they are never hidden by the box
    let reserve = 200;
    let longest = '';
    for (const sid in STORIES) {
      for (const k in STORIES[sid].nodes) {
        const s = tmpl(STORIES[sid].nodes[k].text);
        if (s.length > longest.length) longest = s;
      }
    }
    const measure = () => {
      const wrap = document.createElement('div');
      wrap.className = 'summons theme-dark';
      wrap.style.cssText = `position:absolute;visibility:hidden;left:-9999px;top:0;width:${window.innerWidth}px`;
      wrap.innerHTML = '<div class="story-bar"><p class="story-line"></p></div>';
      const lineEl = wrap.querySelector('.story-line');
      if (lineEl) lineEl.textContent = longest;
      document.body.appendChild(wrap);
      const bar = wrap.querySelector('.story-bar') as HTMLElement | null;
      reserve = (bar ? bar.offsetHeight : 180) + 16;
      document.body.removeChild(wrap);
      setReserveH(reserve);
    };
    const fit = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = true;
      measure();
    };
    fit();
    window.addEventListener('resize', fit);

    const mix = (c1: number[], c2: number[], t: number) =>
      `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
    const ell = (x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 0) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      if (stroke) {
        g.lineWidth = lw;
        g.strokeStyle = stroke;
        g.stroke();
      }
    };

    const drawCapy = (a: Actor, warmth: number, blink: number, scale: number) => {
      if (a.vis < 0.02) return;
      const x = a.x * W;
      const y = a.y * H;
      const R = Math.min(W, H) * 0.075 * scale;
      g.globalAlpha = a.vis;
      const fur = mix([120, 96, 64], [182, 146, 102], 0.3 + warmth * 0.4);
      const furDark = mix([92, 72, 46], [150, 118, 80], 0.3 + warmth * 0.4);
      const line = '#241a10';
      const lw = R * 0.055;
      const fr = (cx: number, cy: number, rx: number, ry: number, f: string) => ell(cx, cy, rx, ry, f, line, lw);
      // little feet peeking out at the bottom
      fr(x - R * 0.4, y + R * 0.82, R * 0.22, R * 0.14, furDark);
      fr(x + R * 0.4, y + R * 0.82, R * 0.22, R * 0.14, furDark);
      // ears with a soft inner shade
      fr(x - R * 0.6, y - R * 0.62, R * 0.21, R * 0.21, fur);
      fr(x + R * 0.6, y - R * 0.62, R * 0.21, R * 0.21, fur);
      ell(x - R * 0.6, y - R * 0.58, R * 0.1, R * 0.1, furDark);
      ell(x + R * 0.6, y - R * 0.58, R * 0.1, R * 0.1, furDark);
      // one soft round body-and-head
      fr(x, y, R, R * 0.94, fur);
      // stubby arms resting on the tummy
      fr(x - R * 0.74, y + R * 0.36, R * 0.18, R * 0.25, fur);
      fr(x + R * 0.74, y + R * 0.36, R * 0.18, R * 0.25, fur);
      // muzzle
      ell(x, y + R * 0.26, R * 0.36, R * 0.28, mix([90, 72, 50], [216, 182, 132], 0.2 + warmth * 0.4));
      // warm blush that grows with the moment
      if (warmth > 0.2) {
        g.globalAlpha = a.vis * Math.min(1, (warmth - 0.2) / 0.5) * 0.55;
        ell(x - R * 0.52, y + R * 0.04, R * 0.16, R * 0.1, '#ff9a86');
        ell(x + R * 0.52, y + R * 0.04, R * 0.16, R * 0.1, '#ff9a86');
        g.globalAlpha = a.vis;
      }
      const ex = R * 0.34;
      const ey = y - R * 0.14;
      g.fillStyle = line;
      if (a.expr === 'soft' || a.expr === 'ache') {
        g.lineWidth = R * 0.06;
        g.strokeStyle = line;
        g.lineCap = 'round';
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.arc(x + sx * ex, ey, R * 0.11, a.expr === 'ache' ? Math.PI * 0.15 : Math.PI * 1.1, a.expr === 'ache' ? Math.PI * 0.85 : Math.PI * 1.9);
          g.stroke();
        }
        g.lineCap = 'butt';
      } else if (blink > 0.5) {
        g.lineWidth = R * 0.06;
        g.strokeStyle = line;
        g.lineCap = 'round';
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.moveTo(x + sx * ex - R * 0.12, ey);
          g.lineTo(x + sx * ex + R * 0.12, ey);
          g.stroke();
        }
        g.lineCap = 'butt';
      } else {
        const big = a.expr === 'afraid' ? 1.25 : 1;
        for (const sx of [-1, 1]) {
          ell(x + sx * ex, ey, R * 0.13 * big, R * 0.16 * big, line);
          ell(x + sx * ex + R * 0.045, ey - R * 0.055, R * 0.052, R * 0.052, '#ffffff');
          ell(x + sx * ex - R * 0.035, ey + R * 0.05, R * 0.022, R * 0.022, 'rgba(255,255,255,0.7)');
        }
      }
      // nose
      ell(x, y + R * 0.12, R * 0.08, R * 0.055, line);
      // mouth: a tiny smile, or a small wobble when aching
      g.lineWidth = R * 0.04;
      g.strokeStyle = line;
      g.lineCap = 'round';
      g.beginPath();
      if (a.expr === 'ache') g.arc(x, y + R * 0.3, R * 0.11, Math.PI * 1.15, Math.PI * 1.85);
      else g.arc(x, y + R * 0.17, R * 0.12, Math.PI * 0.12, Math.PI * 0.88);
      g.stroke();
      g.lineCap = 'butt';
      // the orange returns above the head in warm, hopeful moments
      if (warmth > 0.3) {
        const oa = a.vis * Math.min(1, (warmth - 0.3) / 0.4);
        g.globalAlpha = oa;
        ell(x, y - R * 0.86, R * 0.16, R * 0.16, '#ff9f33', '#5c3b16', R * 0.05);
        ell(x - R * 0.06, y - R * 0.92, R * 0.04, R * 0.04, '#ffe3b0');
        g.fillStyle = '#5fbf52';
        g.beginPath();
        g.ellipse(x + R * 0.05, y - R * 1.04, R * 0.09, R * 0.045, -0.5, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    };

    const drawMush = (a: Actor, warmth: number, blink: number, scale: number, glow: number) => {
      if (a.vis < 0.02) return;
      const x = a.x * W;
      const y = a.y * H;
      const R = Math.min(W, H) * 0.07 * scale;
      g.globalAlpha = a.vis;
      const line = '#241a10';
      const lw = R * 0.055;
      const stem = mix([206, 200, 180], [246, 240, 216], 0.4 + warmth * 0.4);
      const capCol = mix([176, 92, 102], [224, 112, 124], 0.4 + warmth * 0.4);
      // soft halo glow, gently pulsing like a held breath
      const gl = g.createRadialGradient(x, y - R * 0.1, 0, x, y - R * 0.1, R * 2.6);
      gl.addColorStop(0, `rgba(200,240,210,${0.32 * a.vis * (0.4 + warmth) * glow})`);
      gl.addColorStop(1, 'rgba(200,240,210,0)');
      g.fillStyle = gl;
      g.fillRect(x - R * 2.6, y - R * 2.6, R * 5.2, R * 5.2);
      // stubby arms
      ell(x - R * 0.58, y + R * 0.34, R * 0.16, R * 0.22, stem, line, lw);
      ell(x + R * 0.58, y + R * 0.34, R * 0.16, R * 0.22, stem, line, lw);
      // stem body
      ell(x, y + R * 0.2, R * 0.64, R * 0.8, stem, line, lw);
      // cap
      const capY = y - R * 0.32;
      g.beginPath();
      g.ellipse(x, capY, R * 1.02, R * 0.74, 0, Math.PI, 0);
      g.closePath();
      g.fillStyle = capCol;
      g.fill();
      g.lineWidth = lw;
      g.strokeStyle = line;
      g.stroke();
      // pale underside rim
      g.beginPath();
      g.ellipse(x, capY, R * 1.02, R * 0.16, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = mix([150, 72, 80], [238, 202, 172], 0.3 + warmth * 0.4);
      g.fill();
      // cute spots
      g.fillStyle = 'rgba(246,246,236,0.92)';
      ell(x - R * 0.46, capY - R * 0.2, R * 0.13, R * 0.1, 'rgba(246,246,236,0.92)');
      ell(x + R * 0.34, capY - R * 0.3, R * 0.1, R * 0.08, 'rgba(246,246,236,0.92)');
      ell(x + R * 0.04, capY - R * 0.06, R * 0.08, R * 0.06, 'rgba(246,246,236,0.92)');
      // warm blush
      if (warmth > 0.2) {
        g.globalAlpha = a.vis * Math.min(1, (warmth - 0.2) / 0.5) * 0.5;
        ell(x - R * 0.38, y + R * 0.12, R * 0.13, R * 0.08, '#ff8f9c');
        ell(x + R * 0.38, y + R * 0.12, R * 0.13, R * 0.08, '#ff8f9c');
        g.globalAlpha = a.vis;
      }
      const ex = R * 0.24;
      const ey = y + R * 0.06;
      g.fillStyle = line;
      if (a.expr === 'ache') {
        g.lineWidth = R * 0.05;
        g.strokeStyle = line;
        g.lineCap = 'round';
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.arc(x + sx * ex, ey, R * 0.09, Math.PI * 0.15, Math.PI * 0.85);
          g.stroke();
        }
        g.lineCap = 'butt';
      } else if (blink > 0.5) {
        g.lineWidth = R * 0.055;
        g.strokeStyle = line;
        g.lineCap = 'round';
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.moveTo(x + sx * ex - R * 0.1, ey);
          g.lineTo(x + sx * ex + R * 0.1, ey);
          g.stroke();
        }
        g.lineCap = 'butt';
      } else {
        for (const sx of [-1, 1]) {
          ell(x + sx * ex, ey, R * 0.1, R * 0.12, line);
          ell(x + sx * ex + R * 0.035, ey - R * 0.045, R * 0.04, R * 0.04, '#ffffff');
        }
      }
      // mouth: a tiny smile, or a small wobble when aching
      g.lineWidth = R * 0.038;
      g.strokeStyle = line;
      g.lineCap = 'round';
      g.beginPath();
      if (a.expr === 'ache') g.arc(x, y + R * 0.28, R * 0.09, Math.PI * 1.15, Math.PI * 1.85);
      else g.arc(x, y + R * 0.14, R * 0.1, Math.PI * 0.12, Math.PI * 0.88);
      g.stroke();
      g.lineCap = 'butt';
      g.globalAlpha = 1;
    };

    const drawSpark = (cx: number, cy: number, s: number, a: number) => {
      g.globalAlpha = a;
      g.strokeStyle = '#fff3bf';
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx - s, cy);
      g.lineTo(cx + s, cy);
      g.moveTo(cx, cy - s);
      g.lineTo(cx, cy + s);
      g.stroke();
      g.lineCap = 'butt';
      ell(cx, cy, 1.7, 1.7, '#ffffff');
      g.globalAlpha = 1;
    };

    const drawHeart = (cx: number, cy: number, s: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(cx, cy + s * 0.32);
      g.bezierCurveTo(cx - s, cy - s * 0.4, cx - s * 0.5, cy - s, cx, cy - s * 0.35);
      g.bezierCurveTo(cx + s * 0.5, cy - s, cx + s, cy - s * 0.4, cx, cy + s * 0.32);
      g.fill();
    };

    const drawScene = (scene: SceneT, nf: number, t: number, groundY: number) => {
      const top = mix([26, 20, 50], [233, 215, 184], nf);
      const bot = mix([52, 26, 64], [245, 232, 208], nf);
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bot);
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      const floorY = groundY;

      if (scene === 'room') {
        g.fillStyle = mix([44, 32, 58], [244, 230, 216], nf);
        g.fillRect(0, floorY, W, H - floorY);
        const bx = W * 0.62;
        // a cozy hanging lamp: short warm cord + round glowing bulb
        g.strokeStyle = 'rgba(150,116,78,0.45)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(bx, 0);
        g.lineTo(bx, H * 0.16);
        g.stroke();
        const bl = g.createRadialGradient(bx, H * 0.2, 0, bx, H * 0.55, H * 0.6);
        bl.addColorStop(0, `rgba(255,236,180,${0.5 - nf * 0.25})`);
        bl.addColorStop(1, 'rgba(255,236,180,0)');
        g.fillStyle = bl;
        g.fillRect(0, 0, W, H);
        ell(bx, H * 0.185, 11, 12, '#caa15e'); // shade
        ell(bx, H * 0.205, 10, 7, '#ffe6a0'); // warm glow under the shade
        ell(bx, H * 0.205, 4, 4, '#fff6d2'); // bulb core
        g.fillStyle = mix([58, 42, 52], [228, 208, 188], nf);
        g.fillRect(W * 0.5, floorY - 40, W * 0.16, 40);
        // last night's orange soda, going flat on the bedside table
        g.fillStyle = '#ff8a33';
        g.fillRect(W * 0.5 + 8, floorY - 62, 11, 22);
        ell(W * 0.5 + 13.5, floorY - 62, 6, 3, '#ff9f4a');
      } else if (scene === 'park') {
        g.fillStyle = `rgba(255,247,214,${0.45 + nf * 0.4})`;
        g.beginPath();
        g.arc(W * 0.8, H * 0.2, 30, 0, 6.28);
        g.fill();
        g.fillStyle = mix([46, 40, 96], [200, 228, 202], nf);
        g.beginPath();
        g.moveTo(0, H * 0.7);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.7 - Math.sin(x * 0.008) * 30 - 14);
        g.lineTo(W, H);
        g.lineTo(0, H);
        g.fill();
        g.fillStyle = mix([30, 70, 66], [180, 218, 178], nf);
        g.fillRect(0, groundY, W, H - groundY);
        for (const [tx, sc] of [[0.16, 1], [0.86, 0.82], [0.3, 0.6]] as [number, number][]) {
          const bx = tx * W;
          const by = groundY;
          const th = H * 0.3 * sc;
          const glw = g.createRadialGradient(bx, by - th, 0, bx, by - th, 120 * sc);
          glw.addColorStop(0, `rgba(255,140,185,${0.28 * (0.4 + nf)})`);
          glw.addColorStop(1, 'rgba(255,140,185,0)');
          g.fillStyle = glw;
          g.fillRect(bx - 120 * sc, by - th - 120 * sc, 240 * sc, 240 * sc);
          g.fillStyle = mix([120, 110, 90], [238, 228, 206], nf);
          g.fillRect(bx - 9 * sc, by - th, 18 * sc, th);
          g.beginPath();
          g.ellipse(bx, by - th, 46 * sc, 32 * sc, 0, Math.PI, 0);
          g.closePath();
          g.fillStyle = '#ff9fb4';
          g.fill();
          g.lineWidth = 2;
          g.strokeStyle = '#c87890';
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.9)';
          ell(bx - 16 * sc, by - th - 8 * sc, 6 * sc, 5 * sc, 'rgba(255,255,255,0.9)');
        }
      } else if (scene === 'rain') {
        g.fillStyle = mix([36, 36, 74], [210, 218, 230], nf);
        g.fillRect(0, groundY, W, H - groundY);
        g.fillStyle = mix([30, 44, 78], [190, 212, 202], nf);
        g.beginPath();
        g.moveTo(0, H * 0.74);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.74 - Math.sin(x * 0.008) * 20 - 10);
        g.lineTo(W, H);
        g.lineTo(0, H);
        g.fill();
        g.fillStyle = 'rgba(180,200,220,0.14)';
        ell(W * 0.5, H * 0.92, W * 0.4, 18, 'rgba(180,200,220,0.14)');
      } else if (scene === 'cafe') {
        // a warm candlelit evening cafe
        const cwall = g.createLinearGradient(0, 0, 0, H);
        cwall.addColorStop(0, mix([70, 36, 44], [236, 212, 196], 0.5 + nf * 0.3));
        cwall.addColorStop(1, mix([46, 22, 36], [224, 196, 182], 0.5 + nf * 0.3));
        g.fillStyle = cwall;
        g.fillRect(0, 0, W, H);
        const wx = W * 0.08;
        const wy = H * 0.12;
        const ww = W * 0.32;
        const wh = H * 0.34;
        g.fillStyle = mix([10, 14, 34], [44, 44, 84], nf * 0.5);
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(236,238,255,0.9)';
        g.beginPath();
        g.arc(wx + ww * 0.7, wy + wh * 0.34, 16, 0, 6.28);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 16; i++) g.fillRect(wx + ((i * 41) % ww), wy + ((i * 23) % (wh * 0.6)), 1.4, 1.4);
        g.strokeStyle = 'rgba(20,12,8,0.6)';
        g.lineWidth = 6;
        g.strokeRect(wx, wy, ww, wh);
        g.beginPath();
        g.moveTo(wx + ww / 2, wy);
        g.lineTo(wx + ww / 2, wy + wh);
        g.moveTo(wx, wy + wh / 2);
        g.lineTo(wx + ww, wy + wh / 2);
        g.stroke();
        g.strokeStyle = 'rgba(120,80,50,0.6)';
        g.lineWidth = 2;
        g.beginPath();
        for (let x = 0; x <= W; x += 10) g.lineTo(x, H * 0.07 + Math.sin(x * 0.02) * 7);
        g.stroke();
        for (let x = 24; x <= W; x += 48) ell(x, H * 0.07 + Math.sin(x * 0.02) * 7 + 5, 3, 3, '#ffcf6a');
        g.fillStyle = mix([50, 28, 32], [224, 200, 182], 0.5 + nf * 0.3);
        g.fillRect(0, floorY, W, H - floorY);
        // candle sits exactly between the two of them
        const ccx = ((S.capy.x + S.mush.x) / 2) * W;
        g.fillStyle = mix([40, 28, 22], [120, 86, 60], 0.5 + nf * 0.3);
        g.fillRect(ccx - W * 0.08, floorY - 34, W * 0.16, 34);
        const tt = floorY - 34;
        const cg = g.createRadialGradient(ccx, tt - 16, 0, ccx, tt - 16, 150);
        cg.addColorStop(0, 'rgba(255,200,120,0.45)');
        cg.addColorStop(1, 'rgba(255,200,120,0)');
        g.fillStyle = cg;
        g.fillRect(ccx - 150, tt - 166, 300, 300);
        ell(ccx, tt, 9, 3, '#c79f5c'); // little dish
        g.fillStyle = '#f1e4cb';
        g.fillRect(ccx - 5, tt - 13, 10, 13); // chunky wax body
        ell(ccx, tt - 13, 5, 2.2, '#e6d3af'); // melted top
        const fl = Math.sin(t * 9) * 0.6;
        g.fillStyle = '#ffd98a';
        ell(ccx + fl, tt - 19, 2.6, 5.5 + Math.sin(t * 12) * 0.8, '#ffd98a'); // flame, flickering
        g.fillStyle = '#fff4c6';
        ell(ccx + fl, tt - 18, 1.2, 3, '#fff4c6'); // flame core
      } else if (scene === 'meadow') {
        // bright, sunny, storybook field
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#c2e9f6');
        sky.addColorStop(1, '#f8f4e0');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        const sx = W * 0.78;
        const sy = H * 0.2;
        const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 130);
        sg.addColorStop(0, 'rgba(255,240,180,0.9)');
        sg.addColorStop(1, 'rgba(255,240,180,0)');
        g.fillStyle = sg;
        g.fillRect(sx - 130, sy - 130, 260, 260);
        ell(sx, sy, 30, 30, '#fff2b0');
        g.fillStyle = '#cbe9ac';
        g.beginPath();
        g.moveTo(0, H * 0.62);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.62 - Math.sin(x * 0.006) * 26);
        g.lineTo(W, H);
        g.lineTo(0, H);
        g.fill();
        g.fillStyle = '#aee08c';
        g.fillRect(0, groundY, W, H - groundY);
        for (let i = 0; i < 12; i++) {
          const fx = (i * 89) % W;
          const fy = groundY + ((i * 53) % 26) + 8;
          ell(fx, fy, 3, 3, ['#ff8fb0', '#ffd24a', '#ffffff'][i % 3]);
        }
      } else if (scene === 'sea') {
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#ffe7c2');
        sky.addColorStop(0.5, '#ffccc0');
        sky.addColorStop(1, '#dcc2e2');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        const hor = H * 0.5;
        const sg = g.createRadialGradient(W * 0.5, hor, 0, W * 0.5, hor, 170);
        sg.addColorStop(0, 'rgba(255,225,150,0.6)');
        sg.addColorStop(1, 'rgba(255,225,150,0)');
        g.fillStyle = sg;
        g.fillRect(W * 0.5 - 170, hor - 170, 340, 340);
        ell(W * 0.5, hor, 26, 26, '#fff0c0');
        const wat = g.createLinearGradient(0, hor, 0, groundY);
        wat.addColorStop(0, '#b2d6ea');
        wat.addColorStop(1, '#92bad8');
        g.fillStyle = wat;
        g.fillRect(0, hor, W, groundY - hor);
        g.strokeStyle = 'rgba(255,240,200,0.4)';
        g.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const yy = hor + 12 + i * ((groundY - hor) / 7);
          g.beginPath();
          g.moveTo(W * 0.5 - (20 + i * 14), yy);
          g.lineTo(W * 0.5 + (20 + i * 14), yy);
          g.stroke();
        }
        g.fillStyle = '#f2e6ca';
        g.fillRect(0, groundY, W, H - groundY);
      } else if (scene === 'wood') {
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#dde3ef');
        sky.addColorStop(1, '#e9eef1');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#b6c0d2';
        for (const tx of [0.1, 0.24, 0.4, 0.62, 0.78, 0.92]) {
          const bx = tx * W;
          const tw = W * 0.045;
          g.fillRect(bx - tw / 2, 0, tw, groundY);
          g.beginPath();
          g.ellipse(bx, groundY - H * 0.28, tw * 1.6, H * 0.16, 0, 0, Math.PI * 2);
          g.fill();
        }
        for (let i = 0; i < 3; i++) {
          g.globalAlpha = 0.06;
          g.fillStyle = '#aebfc4';
          ell(((i * 420 + t * 16) % (W + 300)) - 150, H * (0.45 + i * 0.14), 220, 40, '#aebfc4');
          g.globalAlpha = 1;
        }
        g.fillStyle = '#cfe0d2';
        g.fillRect(0, groundY, W, H - groundY);
        // little sleeping mushrooms glowing softly along the path
        for (const gx of [0.18, 0.33, 0.69, 0.83]) {
          const mx = gx * W;
          const gmg = g.createRadialGradient(mx, groundY - 6, 0, mx, groundY - 6, 48);
          gmg.addColorStop(0, 'rgba(140,222,178,0.6)');
          gmg.addColorStop(1, 'rgba(140,222,178,0)');
          g.fillStyle = gmg;
          g.fillRect(mx - 48, groundY - 54, 96, 96);
          ell(mx, groundY - 4, 8, 6, '#d6f3df', '#8fb89c', 1.5);
        }
      } else if (scene === 'stars') {
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#cfd6ee');
        sky.addColorStop(1, '#ecdef2');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        // a soft pastel nebula bloom
        const neb = g.createRadialGradient(W * 0.3, H * 0.35, 0, W * 0.3, H * 0.35, W * 0.4);
        neb.addColorStop(0, 'rgba(196,168,236,0.3)');
        neb.addColorStop(1, 'rgba(196,168,236,0)');
        g.fillStyle = neb;
        g.fillRect(0, 0, W, H);
        const neb2 = g.createRadialGradient(W * 0.72, H * 0.5, 0, W * 0.72, H * 0.5, W * 0.34);
        neb2.addColorStop(0, 'rgba(160,210,224,0.26)');
        neb2.addColorStop(1, 'rgba(160,210,224,0)');
        g.fillStyle = neb2;
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 80; i++) {
          const sx = (i * 97.3) % W;
          const sy = (i * 53.7) % (H * 0.7);
          g.globalAlpha = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + i));
          ell(sx, sy, 1.4, 1.4, '#b3a6dd');
        }
        g.globalAlpha = 1;
        const mg = g.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, 130);
        mg.addColorStop(0, 'rgba(220,225,255,0.3)');
        mg.addColorStop(1, 'rgba(220,225,255,0)');
        g.fillStyle = mg;
        g.fillRect(W * 0.8 - 130, H * 0.2 - 130, 260, 260);
        ell(W * 0.8, H * 0.2, 24, 24, '#fff6e4');
        g.fillStyle = '#c4bcdc';
        g.beginPath();
        g.moveTo(0, H * 0.7);
        for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.7 - Math.sin(x * 0.005) * 24);
        g.lineTo(W, H);
        g.lineTo(0, H);
        g.fill();
        g.fillStyle = '#ccc2e0';
        g.fillRect(0, groundY, W, H - groundY);
      } else if (scene === 'autumn') {
        // amber dusk wood: the last warm day
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#efe0f0');
        sky.addColorStop(1, '#ffd9a2');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        const sx = W * 0.22;
        const sy = H * 0.32;
        const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 150);
        sg.addColorStop(0, 'rgba(255,198,118,0.5)');
        sg.addColorStop(1, 'rgba(255,198,118,0)');
        g.fillStyle = sg;
        g.fillRect(sx - 150, sy - 150, 300, 300);
        ell(sx, sy, 22, 22, '#ffd58a');
        for (const [tx, sc, col] of [[0.14, 1, '#f2ab82'], [0.84, 0.86, '#f8c79a'], [0.5, 0.72, '#eaa078']] as [number, number, string][]) {
          const bx = tx * W;
          const by = groundY;
          const th = H * 0.34 * sc;
          g.fillStyle = '#c6ad94';
          g.fillRect(bx - 8 * sc, by - th, 16 * sc, th);
          ell(bx, by - th, 54 * sc, 42 * sc, col);
          ell(bx - 22 * sc, by - th + 10 * sc, 28 * sc, 24 * sc, col);
          ell(bx + 22 * sc, by - th + 8 * sc, 26 * sc, 22 * sc, col);
        }
        g.fillStyle = '#ecd6ae';
        g.fillRect(0, groundY, W, H - groundY);
        // drifting leaves
        for (let i = 0; i < 16; i++) {
          const lx = (i * 97 + t * 26) % W;
          const ly = (i * 61 + t * 52) % H;
          g.globalAlpha = 0.75;
          ell(lx, ly + Math.sin(t + i) * 4, 3.2, 2, ['#f0b488', '#e89a72', '#f0c48e'][i % 3]);
          g.globalAlpha = 1;
        }
      } else if (scene === 'cottage') {
        // a warm firelit cabin: safe at last
        const wall = g.createLinearGradient(0, 0, 0, H);
        wall.addColorStop(0, '#ecd8be');
        wall.addColorStop(1, '#dcc4a4');
        g.fillStyle = wall;
        g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(120,90,60,0.18)';
        g.lineWidth = 2;
        for (let y = H * 0.12; y < groundY; y += H * 0.12) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(W, y);
          g.stroke();
        }
        // a little window onto the night
        const wx = W * 0.66;
        const wy = H * 0.16;
        const ww = W * 0.2;
        const wh = H * 0.26;
        g.fillStyle = '#4a5786';
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 10; i++) g.fillRect(wx + ((i * 37) % ww), wy + ((i * 23) % wh), 1.4, 1.4);
        g.strokeStyle = 'rgba(120,90,60,0.6)';
        g.lineWidth = 5;
        g.strokeRect(wx, wy, ww, wh);
        // fireplace on the left
        const fx = W * 0.16;
        const fy = groundY;
        g.fillStyle = '#1a120c';
        g.fillRect(fx - 52, fy - 120, 104, 120);
        const fg = g.createRadialGradient(fx, fy - 44, 0, fx, fy - 44, 190);
        fg.addColorStop(0, 'rgba(255,158,58,0.55)');
        fg.addColorStop(1, 'rgba(255,158,58,0)');
        g.fillStyle = fg;
        g.fillRect(fx - 190, fy - 234, 380, 380);
        for (let i = -1; i <= 1; i++) ell(fx + i * 16, fy - 34 + Math.sin(t * 6 + i) * 3, 9, 24, ['#ff7a2a', '#ffb24a', '#ffd86a'][i + 1]);
        ell(fx, fy - 24, 14, 10, '#ffe39a');
        g.fillStyle = '#d8c0a0';
        g.fillRect(0, groundY, W, H - groundY);
      } else if (scene === 'rome') {
        // a golden Roman dusk: warm-stone skyline, a dome, string lights
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#ffd9ac');
        sky.addColorStop(0.5, '#ffc2b6');
        sky.addColorStop(1, '#d8aece');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        const sx = W * 0.74;
        const sy = H * 0.26;
        const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 170);
        sg.addColorStop(0, 'rgba(255,236,184,0.7)');
        sg.addColorStop(1, 'rgba(255,236,184,0)');
        g.fillStyle = sg;
        g.fillRect(sx - 170, sy - 170, 340, 340);
        ell(sx, sy, 24, 24, '#fff1c6');
        const horizon = groundY;
        g.fillStyle = '#d8b89e';
        // skyline boxes rising from the terrace
        for (const [bx, bw, bh] of [[0.02, 0.13, 0.16], [0.5, 0.15, 0.2], [0.64, 0.09, 0.13], [0.86, 0.14, 0.18]] as [number, number, number][]) {
          g.fillRect(bx * W, horizon - bh * H, bw * W, bh * H);
        }
        // a great dome, centre-left
        const dx = W * 0.3;
        g.fillRect(dx - 46, horizon - H * 0.16, 92, H * 0.16);
        g.beginPath();
        g.ellipse(dx, horizon - H * 0.16, 48, 54, 0, Math.PI, 0);
        g.closePath();
        g.fill();
        g.fillRect(dx - 5, horizon - H * 0.16 - 64, 10, 14); // lantern
        // terrace floor
        g.fillStyle = '#e8d0b4';
        g.fillRect(0, groundY, W, H - groundY);
        // warm string lights across the top
        g.strokeStyle = 'rgba(120,80,50,0.5)';
        g.lineWidth = 2;
        g.beginPath();
        for (let x = 0; x <= W; x += 10) g.lineTo(x, H * 0.08 + Math.sin(x * 0.02) * 8);
        g.stroke();
        for (let x = 20; x <= W; x += 44) ell(x, H * 0.08 + Math.sin(x * 0.02) * 8 + 5, 3, 3, '#ffd98a');
      } else {
        // dawn
        g.fillStyle = mix([78, 62, 104], [230, 224, 238], nf);
        g.fillRect(0, floorY, W, H - floorY);
        const wx = W * 0.3;
        const wy = H * 0.12;
        const ww = W * 0.4;
        const wh = H * 0.4;
        const sky = g.createLinearGradient(0, wy, 0, wy + wh);
        sky.addColorStop(0, '#b6c0e6');
        sky.addColorStop(0.55, '#f2c2a0');
        sky.addColorStop(1, '#ffe0b0');
        g.fillStyle = sky;
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,250,235,0.95)';
        g.beginPath();
        g.arc(wx + ww * 0.7, wy + wh * 0.4, 22, 0, 6.28);
        g.fill();
        g.strokeStyle = 'rgba(60,46,30,0.5)';
        g.lineWidth = 6;
        g.strokeRect(wx, wy, ww, wh);
        g.beginPath();
        g.moveTo(wx + ww / 2, wy);
        g.lineTo(wx + ww / 2, wy + wh);
        g.moveTo(wx, wy + wh / 2);
        g.lineTo(wx + ww, wy + wh / 2);
        g.stroke();
      }

      // soften the horizon: blend the hard seam where flat ground meets the scene
      const seam = g.createLinearGradient(0, groundY - 30, 0, groundY + 18);
      seam.addColorStop(0, 'rgba(110,90,70,0)');
      seam.addColorStop(0.62, 'rgba(110,90,70,0.12)');
      seam.addColorStop(1, 'rgba(110,90,70,0)');
      g.fillStyle = seam;
      g.fillRect(0, groundY - 30, W, 48);

      g.globalAlpha = 0.06 + nf * 0.04;
      g.fillStyle = '#cfd6df';
      for (let i = 0; i < 3; i++) {
        const fx2 = ((i * 420 + t * 12) % (W + 300)) - 150;
        ell(fx2, H * (0.5 + i * 0.12), 200, 50, '#cfd6df');
      }
      g.globalAlpha = 1;
    };

    // umbrella over the pair + rain streaks, drawn in front of the characters
    const drawRainOverlay = (t: number) => {
      const ux = W * 0.5;
      const uy = H * 0.46;
      const rad = Math.min(W, H) * 0.22;
      g.strokeStyle = '#6b4a2a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(ux, uy);
      g.lineTo(ux, H * 0.62);
      g.stroke();
      g.beginPath();
      g.ellipse(ux, uy, rad, rad * 0.62, 0, Math.PI, 0);
      g.closePath();
      g.fillStyle = '#d65a6a';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#7c2e3a';
      g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(ux, uy - rad * 0.62);
        g.lineTo(ux + i * rad * 0.42, uy);
        g.stroke();
      }
      g.strokeStyle = 'rgba(205,218,232,0.45)';
      g.lineWidth = 1.4;
      for (let i = 0; i < 90; i++) {
        const rx = (i * 57 + t * 700) % W;
        const ry = (i * 89 + t * 1100) % H;
        g.beginPath();
        g.moveTo(rx, ry);
        g.lineTo(rx - 4, ry + 13);
        g.stroke();
      }
    };

    // ---- gentle ambient music: a soft chord pad + a music-box twinkle ----
    let actx: AudioContext | null = null;
    let master: GainNode | null = null;
    let pad: { o: OscillatorNode; g: GainNode }[] = [];
    let playing = false;
    let arpTimer = 0;
    const noteFreq = (root: number, semi: number) => root * Math.pow(2, semi / 12);
    const startMusic = () => {
      try {
        if (playing) return;
        actx = actx || new AudioContext();
        if (actx.state === 'suspended') void actx.resume();
        master = actx.createGain();
        master.gain.value = 0;
        master.connect(actx.destination);
        master.gain.linearRampToValueAtTime(soundRef.current ? 0.16 : 0, actx.currentTime + 2.6);
        const lp = actx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        lp.connect(master);
        const m = musicMoodRef.current;
        const chord = m.major ? [0, 4, 7] : [0, 3, 7];
        pad = chord.map((semi, i) => {
          const o = actx!.createOscillator();
          o.type = 'triangle';
          o.frequency.value = noteFreq(m.root, semi - 12);
          o.detune.value = (i - 1) * 4;
          const g = actx!.createGain();
          g.gain.value = 0.05;
          o.connect(g);
          g.connect(lp);
          o.start();
          return { o, g };
        });
        playing = true;
        // a gentle rising chime the moment the story begins (its own channel, heard over the fade-in)
        if (soundRef.current) {
          const chimeOut = actx.createGain();
          chimeOut.gain.value = 0.13;
          chimeOut.connect(actx.destination);
          [0, 4, 7, 12].forEach((semi, i) => {
            const o = actx!.createOscillator();
            o.type = 'sine';
            o.frequency.value = noteFreq(m.root, semi);
            const g = actx!.createGain();
            const tt = actx!.currentTime + 0.04 + i * 0.13;
            g.gain.setValueAtTime(0, tt);
            g.gain.linearRampToValueAtTime(0.1, tt + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0008, tt + 1.0);
            o.connect(g);
            g.connect(chimeOut);
            o.start(tt);
            o.stop(tt + 1.1);
          });
        }
        const arp = () => {
          if (!playing || !actx || !master) return;
          const mm = musicMoodRef.current;
          const scale = mm.major ? [0, 4, 7, 12, 16, 19] : [0, 3, 7, 10, 12, 15];
          const semi = scale[Math.floor(Math.random() * scale.length)];
          const o = actx.createOscillator();
          o.type = 'sine';
          o.frequency.value = noteFreq(mm.root, semi);
          const g = actx.createGain();
          const t0 = actx.currentTime;
          g.gain.setValueAtTime(0, t0);
          g.gain.linearRampToValueAtTime(0.06, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.7);
          o.connect(g);
          g.connect(master);
          o.start(t0);
          o.stop(t0 + 1.8);
          arpTimer = window.setTimeout(arp, mm.tempo * 1000 * (0.72 + Math.random() * 0.55));
        };
        arp();
      } catch {
        /* ignore */
      }
    };
    audioStartRef.current = startMusic;
    // retune the pad to each chapter's mood, and fade with the sound toggle
    const soundPoll = window.setInterval(() => {
      if (!playing || !actx || !master) return;
      // the score swells gently at the warmest, most tender beats
      master.gain.linearRampToValueAtTime(soundRef.current ? 0.12 + S.warmth * 0.09 : 0, actx.currentTime + 0.6);
      const mm = musicMoodRef.current;
      const chord = mm.major ? [0, 4, 7] : [0, 3, 7];
      pad.forEach((p, i) => {
        if (chord[i] !== undefined) p.o.frequency.linearRampToValueAtTime(noteFreq(mm.root, chord[i] - 12), actx!.currentTime + 1.4);
      });
    }, 500);

    // ---- loop ----
    let raf = 0;
    let lastT = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      const t = now / 1000;
      S.frame++;
      const k = Math.min(1, dt * 4);
      for (const a of [S.capy, S.mush]) {
        a.x = lerp(a.x, a.tx, k);
        a.y = lerp(a.y, a.ty, k);
        a.vis = lerp(a.vis, a.tvis, k);
      }
      S.nf = lerp(S.nf, 1, k); // pastel daytime
      S.warmth = lerp(S.warmth, S.tWarmth, k * 0.6);
      S.pop = lerp(S.pop, 0, k * 0.6);
      S.kissA = lerp(S.kissA, S.kiss, k * 0.5);
      S.bury = lerp(S.bury, S.buryT, k * 0.45);
      S.lift = lerp(S.lift, endingRef.current ? 1 : 0, k * 0.5);

      // stand both characters on a floor that always clears the text box
      const groundY = Math.max(H * 0.42, H - reserve);
      drawScene(S.scene, S.nf, t, groundY);
      const capyR = Math.min(W, H) * 0.075;
      const mushR = Math.min(W, H) * 0.07;
      const capyYf = (groundY - capyR * 0.92) / H;
      const mushYf = (groundY - mushR * 0.96) / H;
      // breathing, blinking, glow-pulse and a little bounce on each new line
      const popHop = S.pop * 0.012;
      const blinkC = t % 3.4 < 0.12 ? 1 : 0;
      const blinkM = (t + 1.9) % 4.3 < 0.12 ? 1 : 0;
      const glowPulse = 0.86 + 0.14 * Math.sin(t * 2.2);
      const capyScale = 1 + Math.sin(t * 1.5) * 0.012 + S.pop * 0.06;
      const mushScale = 1 + Math.sin(t * 1.5 + 1) * 0.012 + S.pop * 0.06;
      // at an ending the text box grows tall, so lift the pair up to stay fully in view
      const liftPx = S.lift * H * 0.12;
      const liftF = S.lift * 0.12;
      g.fillStyle = 'rgba(0,0,0,0.28)';
      ell(S.capy.x * W, groundY - liftPx, capyR, 8 * (1 - S.lift * 0.4), `rgba(0,0,0,${0.28 * (1 - S.lift * 0.4)})`);
      if (S.mush.vis > 0.3) ell(S.mush.x * W, groundY - liftPx, mushR, 7 * (1 - S.lift * 0.4), `rgba(0,0,0,${0.22 * S.mush.vis * (1 - S.lift * 0.4)})`);
      const bob = Math.sin(t * 1.1) * 0.004;
      // a held kiss: they press together, eyes shut, and stay there while you read
      const mid = (S.capy.x + S.mush.x) / 2;
      const kp = S.kissA;
      const nz = Math.sin(t * 3.2) * 0.004 * kp; // gentle nuzzle
      let capyDX = (mid - 0.05 - S.capy.x) * kp + nz;
      let mushDX = (mid + 0.05 - S.mush.x) * kp - nz;
      // when not kissing, they lean softly toward each other at warm moments
      if (kp < 0.3 && S.mush.vis > 0.4) {
        const tender = Math.max(0, S.warmth - 0.5) * 2;
        const sway = Math.sin(t * 0.9) * 0.005 * tender;
        capyDX += (mid - S.capy.x) * 0.12 * tender + sway;
        mushDX += (mid - S.mush.x) * 0.12 * tender - sway;
      }
      const kissing = kp > 0.5;
      // bury: she shrinks and lowers into the earth (winter), or grows back up (spring)
      const buryScale = 1 - S.bury * 0.86;
      const burySink = S.bury * 0.045;
      drawMush({ ...S.mush, x: S.mush.x + mushDX, y: mushYf - bob - popHop + burySink - liftF }, S.warmth, kissing ? 1 : blinkM, mushScale * buryScale, glowPulse);
      drawCapy({ ...S.capy, x: S.capy.x + capyDX, y: capyYf + bob - popHop - liftF }, S.warmth, kissing ? 1 : blinkC, capyScale);
      if (kp > 0.2) {
        const hy = capyYf * H - Math.min(W, H) * 0.075 * 1.2;
        const pulse = 1 + Math.sin(t * 5) * 0.14;
        g.globalAlpha = Math.min(1, kp * 1.5);
        drawHeart(mid * W, hy - kp * 16, (12 + kp * 13) * pulse, '#ff5f93');
        g.globalAlpha = 1;
        if (S.frame % 3 === 0) {
          S.hearts.push({ x: mid + (Math.random() - 0.5) * 0.09, y: capyYf - 0.02, vy: -0.003 - Math.random() * 0.0022, t: 0, life: 95 + Math.random() * 55, sz: 5 + Math.random() * 7 });
        }
      }
      // the "mwah": a twinkle-burst at the exact moment their faces meet
      if (kp > 0.7 && !S.kissSpark) {
        S.kissSpark = true;
        for (let i = 0; i < 8; i++) {
          S.sparks.push({ x: mid + (Math.random() - 0.5) * 0.05, y: capyYf - 0.05 + (Math.random() - 0.5) * 0.04, vx: (Math.random() - 0.5) * 0.0018, vy: -0.0006 - Math.random() * 0.0012, t: 0, life: 24 + Math.random() * 16, sz: 4 + Math.random() * 5 });
        }
        for (let i = 0; i < 4; i++) {
          S.hearts.push({ x: mid + (Math.random() - 0.5) * 0.06, y: capyYf - 0.04, vy: -0.0032 - Math.random() * 0.002, t: 0, life: 90, sz: 7 + Math.random() * 6 });
        }
      }
      for (let i = S.sparks.length - 1; i >= 0; i--) {
        const sp = S.sparks[i];
        sp.t++;
        sp.x += sp.vx;
        sp.y += sp.vy;
        const a = Math.max(0, 1 - sp.t / sp.life);
        const tw = 0.5 + 0.5 * Math.sin(sp.t * 0.7);
        drawSpark(sp.x * W, sp.y * H, sp.sz * (0.6 + 0.7 * tw), a * tw);
        if (sp.t > sp.life) S.sparks.splice(i, 1);
      }

      // the orange, physically held out between them at the gift beats
      if (S.orange) {
        const R2 = Math.min(W, H) * 0.075;
        const ox = mid * W;
        const oy = capyYf * H + R2 * 0.28 + Math.sin(t * 1.6) * 2;
        ell(ox, oy, R2 * 0.22, R2 * 0.22, '#ff9f33', '#5c3b16', R2 * 0.05);
        ell(ox - R2 * 0.07, oy - R2 * 0.07, R2 * 0.06, R2 * 0.06, '#ffe3b0');
        g.fillStyle = '#5fbf52';
        g.beginPath();
        g.ellipse(ox + R2 * 0.07, oy - R2 * 0.28, R2 * 0.12, R2 * 0.06, -0.5, 0, Math.PI * 2);
        g.fill();
      }

      // ambient life: gentle drifting motes / fireflies, tuned to the scene
      if (S.scene !== 'rain') {
        if (S.amb.length === 0) {
          for (let i = 0; i < 26; i++)
            S.amb.push({ x: Math.random(), y: Math.random(), ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.9, sz: 1 + Math.random() * 2 });
        }
        const mc =
          S.scene === 'wood' ? '120,196,158'
          : S.scene === 'rome' ? '232,150,180'
          : S.scene === 'stars' ? '168,150,216'
          : S.scene === 'meadow' || S.scene === 'sea' ? '240,178,118'
          : '230,162,118';
        const fall = S.scene === 'rome' || S.scene === 'autumn';
        for (const m of S.amb) {
          m.ph += dt * m.sp;
          m.x += Math.sin(m.ph) * 0.0007;
          m.y += (fall ? 1 : -1) * dt * 0.013 * m.sp;
          if (m.y < -0.06) m.y = 1.06;
          else if (m.y > 1.06) m.y = -0.06;
          if (m.x < -0.05) m.x = 1.05;
          else if (m.x > 1.05) m.x = -0.05;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(m.ph * 1.6));
          g.globalAlpha = 0.4 * tw;
          ell(m.x * W, m.y * H, m.sz, m.sz, `rgb(${mc})`);
        }
        g.globalAlpha = 1;
      }

      for (let i = S.fx.length - 1; i >= 0; i--) {
        const f = S.fx[i];
        f.t++;
        f.y += f.vy;
        const al = Math.max(0, 1 - f.t / f.life);
        g.globalAlpha = al * 0.8;
        g.fillStyle = '#cfeecb';
        ell(f.x * W, f.y * H, 2.2, 2.2, '#cfeecb');
        g.globalAlpha = 1;
        if (f.t > f.life) S.fx.splice(i, 1);
      }

      // floating hearts at the most tender moments
      if (S.warmth > 0.82 && S.frame % 26 === 0) {
        S.hearts.push({
          x: (S.capy.x + S.mush.x) / 2 + (Math.random() - 0.5) * 0.07,
          y: 0.6,
          vy: -0.0022 - Math.random() * 0.0016,
          t: 0,
          life: 120 + Math.random() * 50,
          sz: 6 + Math.random() * 6,
        });
      }
      for (let i = S.hearts.length - 1; i >= 0; i--) {
        const h = S.hearts[i];
        h.t++;
        h.y += h.vy;
        h.x += Math.sin(h.t * 0.05) * 0.0006;
        const al = Math.max(0, 1 - h.t / h.life);
        g.globalAlpha = al * 0.85;
        drawHeart(h.x * W, h.y * H, h.sz, '#ff8fb0');
        g.globalAlpha = 1;
        if (h.t > h.life) S.hearts.splice(i, 1);
      }

      if (S.scene === 'rain') drawRainOverlay(t);

      // a tone veil brings melancholy / dread back to the heavier chapters
      const tone = TONE[chapterRef.current];
      if (tone) {
        g.fillStyle = tone;
        g.fillRect(0, 0, W, H);
      }

      // softer vignette for the bright scenes so happy days actually feel bright
      const bright = S.scene === 'meadow' || S.scene === 'sea';
      const vg = g.createRadialGradient(W * 0.5, H * 0.52, H * 0.2, W * 0.5, H * 0.52, H * 0.85);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(30,22,14,${bright ? 0.2 : 0.5 - S.nf * 0.42})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(soundPoll);
      window.clearTimeout(arpTimer);
      window.removeEventListener('resize', fit);
      playing = false;
      void actx?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // each new line fades its words in one by one, then marks itself revealed
  // so the ending title / tap hint can appear (a tap reveals it instantly)
  useEffect(() => {
    if (!line) return;
    setRevealed(false);
    const words = line.trim().split(/\s+/).length;
    const id = window.setTimeout(() => setRevealed(true), 420 + words * 62);
    return () => window.clearTimeout(id);
  }, [line]);

  // a tap finishes the current line if it is still settling, else moves on
  const onTap = () => {
    if (phase !== 'play') return;
    audioStartRef.current();
    if (!revealedRef.current) {
      setRevealed(true);
      return;
    }
    advanceRef.current();
  };

  const begin = () => {
    const a = (nameA.trim() || DEF.a).slice(0, 16);
    const b = (nameB.trim() || DEF.b).slice(0, 16);
    namesRef.current = { a, b };
    saved.current.names = { a, b };
    saved.current.named = true;
    persist();
    audioStartRef.current(); // begin is a user gesture: music may start now
    setPhase('select');
  };

  const choose = (id: string) => {
    audioStartRef.current(); // picking a chapter is a gesture: ensure music is playing
    setStoryId(id);
    selectStoryRef.current(id);
    setPhase('play');
  };

  const nextMeta = STORY_META[STORY_META.findIndex((s) => s.id === storyId) + 1];
  const chapterAccent = STORY_META.find((s) => s.id === storyId)?.accent || '#e7c06a';

  const restart = () => {
    goToRef.current(currentStartRef.current);
  };


  return (
    <div className="cozy theme-light summons" style={{ ['--chapter' as string]: chapterAccent }}>
      <canvas ref={canvasRef} className="story-canvas" onClick={onTap} />

      {phase === 'home' && (
        <div className="name-overlay">
          <button type="button" className="overlay-back" onClick={onWorlds}>‹ Worlds</button>
          <h1 className="name-title">CAPY &amp; MUSHY</h1>
          <p className="name-sub">the story of how a capybara and a mushroom found their way to each other, in six chapters</p>
          <label>
            your capybara
            <input value={nameA} maxLength={16} onChange={(e) => setNameA(e.target.value)} />
          </label>
          <label>
            your mushroom
            <input value={nameB} maxLength={16} onChange={(e) => setNameB(e.target.value)} />
          </label>
          <button type="button" className="name-begin" onClick={begin}>
            begin
          </button>
        </div>
      )}

      {phase === 'select' && (
        <div className="name-overlay story-pick">
          <h1 className="pick-title">Pick a chapter</h1>
          <p className="name-sub">
            {doneList.length >= STORY_META.length
              ? 'you have read the whole story ♥ (read it again any time)'
              : 'one love story, six chapters (best read in order)'}
          </p>
          <div className="pick-grid">
            {STORY_META.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`pick-card${doneList.includes(s.id) ? ' read' : ''}`}
                style={{ ['--accent' as string]: s.accent }}
                onClick={() => choose(s.id)}
              >
                <span className="pick-top">
                  <span className="pick-chapter">Chapter {i + 1}</span>
                  <span className="pick-icon">{doneList.includes(s.id) ? '♥' : s.icon}</span>
                </span>
                <span className="pick-genre">{s.genre}</span>
                <span className="pick-name">{s.title}</span>
                <span className="pick-tag">{s.tagline}</span>
              </button>
            ))}
          </div>
          <button type="button" className="name-begin pick-back" onClick={() => setPhase('home')}>
            ‹ Names
          </button>
        </div>
      )}

      {phase === 'play' && (
        <>
          <div className="story-progress">
            <span style={{ width: `${total > 1 ? (stepIdx / (total - 1)) * 100 : 0}%` }} />
          </div>
          <div className="story-corner">
            {stepIdx > 0 && (
              <button type="button" className="cozy-soft" onClick={() => backRef.current()}>‹ Back</button>
            )}
            <button type="button" className="cozy-soft" onClick={onWorlds}>‹ Worlds</button>
            <button type="button" className="cozy-soft" onClick={() => setPhase('select')}>Stories</button>
            <button type="button" className="cozy-soft" onClick={restart}>Read again</button>
            <button type="button" className="cozy-soft" onClick={() => setSoundOn((s) => !s)}>
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
          </div>
          <div className="story-stage" style={{ height: reserveH }}>
            <div className="story-bar" onClick={onTap}>
              <p className={`story-line${revealed ? ' is-revealed' : ''}`} key={line}>
                {line.split(' ').map((w, i) => (
                  <span className="word" key={i} style={{ animationDelay: `${i * 0.062}s` }}>
                    {w}
                  </span>
                ))}
              </p>
              {endingTitle && revealed && (
                <div className="story-end">
                  <p className="story-ending">{endingTitle}</p>
                  <div className="story-endrow">
                    <button type="button" className="story-endbtn" onClick={(e) => { e.stopPropagation(); restart(); }}>
                      Read again
                    </button>
                    {nextMeta ? (
                      <button type="button" className="story-endbtn primary" onClick={(e) => { e.stopPropagation(); choose(nextMeta.id); }}>
                        Next chapter ›
                      </button>
                    ) : (
                      <button type="button" className="story-endbtn primary" onClick={(e) => { e.stopPropagation(); setPhase('select'); }}>
                        Back to chapters
                      </button>
                    )}
                  </div>
                </div>
              )}
              {revealed && !endingTitle && <p className="story-tap">tap to continue</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
