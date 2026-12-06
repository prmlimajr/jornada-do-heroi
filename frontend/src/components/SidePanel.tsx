import { useState } from 'react';
import type { GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { CharacterSheet } from './CharacterSheet';
import { InventoryPanel } from './InventoryPanel';

type Tab = 'ficha' | 'inventario';

/** Barra lateral durante o jogo: ficha e inventário em abas. */
export function SidePanel({ game }: { game: GameState }) {
  const [tab, setTab] = useState<Tab>('ficha');
  const act = useGameStore((s) => s.act);
  const hero = game.character;

  return (
    <aside className="sheet side-panel" aria-label="Personagem">
      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ficha'}
          className={tab === 'ficha' ? 'active' : ''}
          onClick={() => setTab('ficha')}
        >
          Ficha
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'inventario'}
          className={tab === 'inventario' ? 'active' : ''}
          onClick={() => setTab('inventario')}
        >
          Inventário
        </button>
      </div>
      {tab === 'ficha' ? (
        <CharacterSheet character={hero} xp={game.xp} gold={game.gold} embedded />
      ) : (
        <InventoryPanel game={game} onAct={act} />
      )}
    </aside>
  );
}
