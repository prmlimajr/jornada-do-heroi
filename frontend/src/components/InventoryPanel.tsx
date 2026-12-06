import {
  DAMAGE_TYPE_NAMES,
  ITEM_CATEGORIES,
  ITEM_CATEGORY_NAMES,
  inventoryView,
} from '@jornada/engine';
import type { ActionView, GameState, InventoryEntry, Item } from '@jornada/engine';

const number = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Resumo mecânico do item, em uma linha. */
function itemStats(item: Item): string {
  switch (item.category) {
    case 'arma': {
      const crit = `${item.critRange < 20 ? `${item.critRange}/` : ''}×${item.critMultiplier}`;
      const hands = item.twoHanded ? ' · duas mãos' : '';
      return `${item.damage} ${DAMAGE_TYPE_NAMES[item.damageType]} · crítico ${crit}${hands}`;
    }
    case 'armadura':
      return (
        `Defesa +${item.defense}${item.heavy ? ' (pesada, sem Des)' : ''}` +
        (item.penalty ? ` · penalidade −${item.penalty}` : '')
      );
    case 'escudo':
      return `Defesa +${item.defense}` + (item.penalty ? ` · penalidade −${item.penalty}` : '');
    case 'consumivel':
      return item.summary;
    case 'material':
    case 'tesouro':
      return `vale ${item.price} PO`;
  }
}

/** Rótulo curto do botão: o verbo da ação. */
function shortLabel(view: ActionView, item: Item): string {
  switch (view.action.type) {
    case 'useItem':
      return item.category === 'consumivel' ? item.verb : 'Usar';
    case 'equip':
      return 'Equipar';
    case 'unequip':
      return 'Guardar';
    case 'drop':
      return 'Largar';
    default:
      return view.label;
  }
}

function Entry({ entry, onAct }: { entry: InventoryEntry; onAct: (id: string) => void }) {
  const { item, qty, equipped, actions } = entry;
  return (
    <li className={`inv-item ${equipped.length ? 'equipped' : ''}`}>
      <div className="inv-line">
        <span className="inv-name" title={item.description}>
          {item.name}
          {qty > 1 && <span className="inv-qty"> ×{qty}</span>}
        </span>
        {equipped.length > 0 && <span className="inv-tag">equipado</span>}
      </div>
      <div className="inv-stats muted">{itemStats(item)}</div>
      {actions.length > 0 && (
        <div className="inv-actions">
          {actions.map((view) => (
            <button
              key={view.id}
              type="button"
              className="btn btn-tiny"
              disabled={view.locked}
              title={view.detail ?? view.label}
              aria-label={view.label}
              onClick={() => onAct(view.id)}
            >
              {shortLabel(view, item)}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

interface Props {
  game: GameState;
  onAct: (actionId: string) => void;
}

export function InventoryPanel({ game, onAct }: Props) {
  const view = inventoryView(game);
  const full = view.used >= view.capacity;

  return (
    <div className="inventory" aria-label="Inventário">
      <p className={`inv-load ${full ? 'low' : ''}`}>
        Carga {number(view.used)} / {view.capacity} espaços
      </p>
      {game.combat && (
        <p className="muted inv-note">Em combate, só dá para usar consumíveis (gasta o turno).</p>
      )}

      <h3>Equipado</h3>
      <dl className="equip-list">
        {view.equipment.map(({ slot, name, item }) => (
          <div key={slot}>
            <dt>{name}</dt>
            <dd className={item ? '' : 'muted'}>
              {item?.name ?? (slot === 'melee' ? 'punhos (1d3)' : '—')}
            </dd>
          </div>
        ))}
      </dl>

      {view.entries.length === 0 && <p className="muted">A mochila está vazia.</p>}
      {ITEM_CATEGORIES.map((category) => {
        const entries = view.entries.filter((e) => e.item.category === category);
        if (entries.length === 0) return null;
        return (
          <section key={category}>
            <h3>{ITEM_CATEGORY_NAMES[category]}</h3>
            <ul className="inv-list">
              {entries.map((entry) => (
                <Entry key={entry.item.id} entry={entry} onAct={onAct} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
