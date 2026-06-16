import { useState } from 'react';
import Garden from './Garden';
import Forager from './Forager';

/**
 * The mushroom world holds two activities you switch between with a tab:
 * the cozy GARDEN you grow, and the FORAGER'S GUIDE where you learn to tell
 * real edible mushrooms from the deadly ones. Shared chrome (Worlds back +
 * the tab bar) lives here so each activity stays focused on its own thing.
 */
export default function MushroomWorld({ onWorlds }: { onWorlds: () => void }) {
  const [tab, setTab] = useState<'garden' | 'forage'>('garden');
  return (
    <div className="mushworld">
      {tab === 'garden' ? <Garden /> : <Forager />}

      <button type="button" className="mw-back" onClick={onWorlds}>
        ‹ Worlds
      </button>
      <div className="mw-tabs">
        <button type="button" className={`mw-tab${tab === 'garden' ? ' active' : ''}`} onClick={() => setTab('garden')}>
          Garden
        </button>
        <button type="button" className={`mw-tab${tab === 'forage' ? ' active' : ''}`} onClick={() => setTab('forage')}>
          Forage
        </button>
      </div>
    </div>
  );
}
