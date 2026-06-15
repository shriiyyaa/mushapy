import { lazy, Suspense, useEffect, useState } from 'react';
import { chipInit, sfx } from './retro/chip';
import CapyQuest from './retro/CapyQuest';
import CapyVolley from './retro/CapyVolley';
import CapyCatch from './retro/CapyCatch';
import IronTanks from './retro/IronTanks';

// Three.js (~450 KB) loads only when the 3D runner is opened.
const CapyRun = lazy(() => import('./run3d/CapyRun'));

type Screen = 'menu' | 'capy' | 'volley' | 'catch' | 'tanks' | 'run3d';

interface GameEntry {
  id: Screen;
  title: string;
  blurb: string;
}

const GAMES: GameEntry[] = [
  { id: 'capy', title: 'CAPY QUEST', blurb: 'Run, jump, stomp, grow. Secrets in the pipes.' },
  { id: 'volley', title: 'CAPY VOLLEY', blurb: '1v1 beach volley. A friend or the CPU.' },
  { id: 'catch', title: 'CAPY CATCH', blurb: 'Catch the oranges, dodge the rocks.' },
  { id: 'tanks', title: 'IRON TANKS', blurb: 'Defend the paw banner. Bricks crumble.' },
  { id: 'run3d', title: 'CAPY RUN 3D', blurb: 'Endless 3D night sprint. Dodge, jump, collect.' },
];

/** The retro arcade: a menu and five original capybara games. */
export default function Arcade({ onHome }: { onHome: () => void }) {
  const [screen, setScreen] = useState<Screen>('menu');
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (screen !== 'menu') return;
    const onKey = (e: KeyboardEvent) => {
      chipInit();
      if (e.key === 'ArrowDown' || e.key === 's') {
        setSel((s) => (s + 1) % GAMES.length);
        sfx.select();
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        setSel((s) => (s + GAMES.length - 1) % GAMES.length);
        sfx.select();
      } else if (e.key === 'Enter' || e.key === ' ') {
        sfx.pause();
        setScreen(GAMES[sel].id);
      } else if (e.key === 'Escape') {
        onHome();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, sel, onHome]);

  const back = () => setScreen('menu');

  if (screen === 'capy') return <CapyQuest onExit={back} />;
  if (screen === 'volley') return <CapyVolley onExit={back} />;
  if (screen === 'catch') return <CapyCatch onExit={back} />;
  if (screen === 'tanks') return <IronTanks onExit={back} />;
  if (screen === 'run3d')
    return (
      <Suspense
        fallback={
          <div className="console">
            <div className="boot">
              <p className="boot-line mono blink">LOADING CAPY RUN 3D . . .</p>
            </div>
          </div>
        }
      >
        <CapyRun onExit={back} />
      </Suspense>
    );

  return (
    <div className="console">
      <div className="checker" aria-hidden="true" />
      <button type="button" className="back-btn" onClick={onHome}>
        ◀ WORLDS
      </button>
      <div className="menu">
        <h1 className="menu-title">CAPYCADE</h1>
        <p className="menu-sub mono">ORIGINAL RETRO COLLECTION · NO ADS · NO LOGINS</p>
        <ul className="menu-list">
          {GAMES.map((gm, i) => (
            <li key={gm.id}>
              <button
                type="button"
                className={`menu-item mono ${i === sel ? 'sel' : ''}`}
                onMouseEnter={() => setSel(i)}
                onClick={() => {
                  chipInit();
                  sfx.pause();
                  setScreen(gm.id);
                }}
              >
                <span className="menu-cursor">{i === sel ? '▶' : ' '}</span>
                <span className="menu-name">{gm.title}</span>
                <span className="menu-blurb">{gm.blurb}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="menu-hint mono blink">SELECT WITH ARROWS · ENTER TO PLAY · ESC FOR WORLDS</p>
        <p className="menu-foot mono">EST. 2026 · MADE WITH LOVE FOR EVERYONE'S CHILDHOOD</p>
      </div>
    </div>
  );
}
