import { useState } from 'react';
import type { GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { CharacterSheet } from './CharacterSheet';
import { InventoryPanel } from './InventoryPanel';
import { MapPanel } from './MapPanel';
import { QuestPanel } from './QuestPanel';

type Tab = 'ficha' | 'inventario' | 'missoes' | 'mapa';

/** Barra lateral durante o jogo: ficha, inventário, missões (no mundo) e mapa, em abas. */
export function SidePanel({ game }: { game: GameState }) {
  const [tab, setTab] = useState<Tab>('ficha');
  const act = useGameStore((s) => s.act);
  const hero = game.character;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'ficha', label: 'Ficha' },
    { id: 'inventario', label: 'Inventário' },
    ...(game.world ? [{ id: 'missoes' as const, label: 'Missões' }] : []),
    ...(game.dungeon || game.world ? [{ id: 'mapa' as const, label: 'Mapa' }] : []),
  ];
  const current = tabs.some((t) => t.id === tab) ? tab : 'ficha';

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
      {current === 'missoes' && <QuestPanel game={game} />}
      {current === 'mapa' && <MapPanel game={game} />}
    </aside>
  );
}
