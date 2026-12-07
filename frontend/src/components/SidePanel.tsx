import { useState } from 'react';
import type { GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { CharacterSheet } from './CharacterSheet';
import { InventoryPanel } from './InventoryPanel';
import { MapPanel } from './MapPanel';

type Tab = 'ficha' | 'inventario' | 'mapa';

/** Barra lateral durante o jogo: ficha, inventário e (em masmorras) mapa, em abas. */
export function SidePanel({ game }: { game: GameState }) {
  const [tab, setTab] = useState<Tab>('ficha');
  const act = useGameStore((s) => s.act);
  const hero = game.character;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'ficha', label: 'Ficha' },
    { id: 'inventario', label: 'Inventário' },
    ...(game.dungeon ? [{ id: 'mapa' as const, label: 'Mapa' }] : []),
  ];
  const current = tab === 'mapa' && !game.dungeon ? 'ficha' : tab;

  return (
    <aside className="sheet side-panel" aria-label="Personagem">
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={current === t.id}
            className={current === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {current === 'ficha' && (
        <CharacterSheet character={hero} xp={game.xp} gold={game.gold} embedded />
      )}
      {current === 'inventario' && <InventoryPanel game={game} onAct={act} />}
      {current === 'mapa' && <MapPanel game={game} />}
    </aside>
  );
}
