import { useState } from 'react';
import MushroomWorld from './garden/MushroomWorld';
import Arcade from './Arcade';

type Where = 'choose' | 'story' | 'arcade';

/** Capy and Mushy, hand-drawn, side by side (with an orange on his head). */
function CapyMushyArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 150 108" role="img" aria-label="a capybara and a mushroom">
      <ellipse cx="52" cy="100" rx="34" ry="6" fill="rgba(70,46,24,0.12)" />
      <ellipse cx="104" cy="100" rx="22" ry="5" fill="rgba(70,46,24,0.1)" />
      <g className="art-capy">
        <circle cx="34" cy="46" r="8" fill="#b88f60" />
        <circle cx="70" cy="46" r="8" fill="#b88f60" />
        <ellipse cx="52" cy="64" rx="30" ry="29" fill="#c79a68" stroke="#3a2a18" strokeWidth="3.2" />
        <ellipse cx="52" cy="72" rx="11" ry="8" fill="#ecc99a" />
        <ellipse cx="40" cy="63" rx="8" ry="4.6" fill="#ff9a86" opacity="0.55" />
        <ellipse cx="64" cy="63" rx="8" ry="4.6" fill="#ff9a86" opacity="0.55" />
        <circle cx="44" cy="58" r="3.6" fill="#241a10" />
        <circle cx="60" cy="58" r="3.6" fill="#241a10" />
        <circle cx="45.4" cy="56.8" r="1.1" fill="#ffffff" />
        <circle cx="61.4" cy="56.8" r="1.1" fill="#ffffff" />
        <ellipse cx="52" cy="66" rx="2.6" ry="1.8" fill="#241a10" />
        <path d="M48 69 a2.4 2.4 0 0 0 4 0 a2.4 2.4 0 0 0 4 0" fill="none" stroke="#241a10" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="52" cy="34" r="7" fill="#ff9f33" stroke="#5c3b16" strokeWidth="2" />
        <ellipse cx="55" cy="28" rx="4" ry="2" fill="#5fbf52" />
      </g>
      <g className="art-mush">
        <ellipse cx="104" cy="76" rx="15" ry="19" fill="#f3ead2" stroke="#3a2a18" strokeWidth="3.2" />
        <path d="M80 72 a24 17 0 0 1 48 0 z" fill="#ff9fb4" stroke="#3a2a18" strokeWidth="3.2" />
        <circle cx="94" cy="64" r="4" fill="#ffffff" />
        <circle cx="116" cy="67" r="3" fill="#ffffff" />
        <circle cx="99" cy="78" r="2.4" fill="#241a10" />
        <circle cx="110" cy="78" r="2.4" fill="#241a10" />
        <ellipse cx="95" cy="82" rx="4" ry="2.5" fill="#ff8f9c" opacity="0.6" />
        <ellipse cx="113" cy="82" rx="4" ry="2.5" fill="#ff8f9c" opacity="0.6" />
      </g>
    </svg>
  );
}

/** A little pastel arcade cabinet with a capy on the screen. */
function ArcadeArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 118" role="img" aria-label="a little arcade cabinet">
      <ellipse cx="50" cy="112" rx="34" ry="5" fill="rgba(70,46,24,0.16)" />
      <g className="art-mush">
        <rect x="18" y="8" width="64" height="100" rx="14" fill="#c0925a" stroke="#6e4a26" strokeWidth="3.2" />
        <path d="M24 14 q3 44 0 90" stroke="rgba(110,74,38,0.28)" strokeWidth="1.6" fill="none" />
        <path d="M76 14 q-3 44 0 90" stroke="rgba(110,74,38,0.28)" strokeWidth="1.6" fill="none" />
        <rect x="27" y="20" width="46" height="36" rx="7" fill="#3a2614" stroke="#6e4a26" strokeWidth="2" />
        <circle cx="50" cy="39" r="10" fill="#c79a68" />
        <circle cx="46" cy="37" r="1.8" fill="#ffffff" />
        <circle cx="54" cy="37" r="1.8" fill="#ffffff" />
        <ellipse cx="50" cy="42" rx="2" ry="1.3" fill="#241a10" />
        <circle cx="38" cy="74" r="6" fill="#e08a4e" stroke="#6e4a26" strokeWidth="2" />
        <circle cx="58" cy="74" r="6" fill="#e8c06a" stroke="#6e4a26" strokeWidth="2" />
        <circle cx="48" cy="88" r="4.5" fill="#d8b48c" stroke="#6e4a26" strokeWidth="2" />
        <rect x="42" y="98" width="16" height="4" rx="2" fill="#6e4a26" />
      </g>
    </svg>
  );
}

/** wildflowers and butterflies, the boho botanical motif that crowns the title. */
function BookBloom({ className }: { className?: string }) {
  const flower = (x: number, y: number, c: string, d: string) => (
    <g key={`f${x}-${y}`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx={x} cy={y - 9} rx="5" ry="9" fill={c} stroke={d} strokeWidth="1.4" transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <circle cx={x} cy={y} r="5" fill={d} />
    </g>
  );
  const fly = (x: number, y: number, c: string) => (
    <g key={`b${x}-${y}`} stroke="#5e4326" strokeWidth="1.3">
      <ellipse cx={x - 5} cy={y - 4} rx="6" ry="8" fill={c} transform={`rotate(-22 ${x} ${y})`} />
      <ellipse cx={x + 5} cy={y - 4} rx="6" ry="8" fill={c} transform={`rotate(22 ${x} ${y})`} />
      <ellipse cx={x - 4} cy={y + 5} rx="4" ry="5" fill={c} />
      <ellipse cx={x + 4} cy={y + 5} rx="4" ry="5" fill={c} />
      <line x1={x} y1={y - 6} x2={x} y2={y + 8} />
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 360 210" aria-hidden="true">
      <g fill="none" stroke="#6e5a3a" strokeWidth="2.5" strokeLinecap="round">
        <path d="M180 210 C 168 156 150 124 140 84" />
        <path d="M180 210 C 192 156 212 124 224 90" />
        <path d="M180 210 C 178 164 176 132 178 100" />
        <path d="M180 210 C 158 168 128 152 108 122" />
        <path d="M180 210 C 202 168 234 152 252 126" />
      </g>
      <g fill="#8aa06e" stroke="#5e7250" strokeWidth="1.4">
        <ellipse cx="158" cy="138" rx="12" ry="6" transform="rotate(-35 158 138)" />
        <ellipse cx="205" cy="140" rx="12" ry="6" transform="rotate(35 205 140)" />
        <ellipse cx="134" cy="152" rx="11" ry="5.5" transform="rotate(-20 134 152)" />
        <ellipse cx="232" cy="154" rx="11" ry="5.5" transform="rotate(20 232 154)" />
      </g>
      {flower(140, 80, '#e0a82e', '#a8761a')}
      {flower(224, 86, '#cf7a4e', '#9a4f2a')}
      {flower(178, 96, '#e89aa0', '#b85f66')}
      {flower(108, 118, '#f0e6cf', '#c9b88f')}
      {flower(252, 122, '#e89aa0', '#b85f66')}
      {fly(84, 92, '#e0a82e')}
      {fly(282, 98, '#cf7a4e')}
      <g fill="#caa15e">
        <circle cx="120" cy="58" r="2.5" />
        <circle cx="244" cy="60" r="2.5" />
        <circle cx="180" cy="36" r="3" />
      </g>
    </svg>
  );
}

function Worlds({ onStory, onArcade }: { onStory: () => void; onArcade: () => void }) {
  return (
    <div className="ws">
      <div className="ws-brand">
        <h1 className="ws-brandtitle">Capy &amp; Mushy</h1>
        <p className="ws-brandsub">a little world of love stories and tiny games</p>
      </div>
      <div className="ws-pages">
        <button type="button" className="ws-half ws-story" onClick={onStory}>
          <CapyMushyArt className="ws-art" />
          <span className="ws-htitle">Mushapy Garden</span>
          <span className="ws-hsub">grow your own glowing mushrooms</span>
          <span className="ws-go">enter ♥</span>
        </button>
        <button type="button" className="ws-half ws-arcade" onClick={onArcade}>
          <ArcadeArt className="ws-art" />
          <span className="ws-htitle">Arcade World</span>
          <span className="ws-hsub">five little capybara games</span>
          <span className="ws-go">enter ✦</span>
        </button>
      </div>
      <BookBloom className="ws-bloom" />
    </div>
  );
}

export default function App() {
  const [where, setWhere] = useState<Where>('choose');
  if (where === 'arcade') return <Arcade onHome={() => setWhere('choose')} />;
  if (where === 'story') return <MushroomWorld onWorlds={() => setWhere('choose')} />;
  return <Worlds onStory={() => setWhere('story')} onArcade={() => setWhere('arcade')} />;
}
