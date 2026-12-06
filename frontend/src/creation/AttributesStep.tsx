import {
  ATTRIBUTES,
  ATTRIBUTE_INFO,
  POINT_BUY_BUDGET,
  canAdjust,
  emptyAttributes,
  formatModifier,
  getClass,
  getRace,
  pointBuyCost,
  pointBuyRemaining,
} from '@jornada/engine';
import type { AttributeId } from '@jornada/engine';
import type { StepProps } from './CharacterCreation';

export function AttributesStep({ draft, onChange }: StepProps) {
  const race = getRace(draft.raceId);
  const cls = getClass(draft.classId);
  const attrs = draft.baseAttributes;
  const remaining = pointBuyRemaining(attrs);

  const racial = (id: AttributeId) =>
    (race?.attributeBonus[id] ?? 0) +
    (race?.freeAttributeBonus && draft.raceAttributeChoices.includes(id)
      ? race.freeAttributeBonus.amount
      : 0);

  const adjust = (id: AttributeId, delta: 1 | -1) => {
    if (!canAdjust(attrs, id, delta)) return;
    onChange({ ...draft, baseAttributes: { ...attrs, [id]: attrs[id] + delta } });
  };

  return (
    <div>
      <h2>Atributos</h2>
      <p className="muted">
        Distribua {POINT_BUY_BUDGET} pontos. Valores vão de -1 (devolve 1 ponto) a +4. Custo: +1 =
        1, +2 = 2, +3 = 4, +4 = 7.
        {cls && (
          <>
            {' '}
            O atributo principal do {cls.name} é{' '}
            <strong>{ATTRIBUTE_INFO[cls.keyAttribute].name}</strong>.
          </>
        )}
      </p>
      <p className={`points ${remaining === 0 ? 'ok' : ''}`}>
        Pontos restantes: <strong>{remaining}</strong>
      </p>
      <table className="attr-table">
        <thead>
          <tr>
            <th>Atributo</th>
            <th>Compra</th>
            <th>Custo</th>
            <th>Raça</th>
            <th>Final</th>
          </tr>
        </thead>
        <tbody>
          {ATTRIBUTES.map((id) => {
            const bonus = racial(id);
            return (
              <tr key={id} className={cls?.keyAttribute === id ? 'key-attr' : ''}>
                <th scope="row">{ATTRIBUTE_INFO[id].name}</th>
                <td className="stepper">
                  <button
                    type="button"
                    aria-label={`Diminuir ${ATTRIBUTE_INFO[id].name}`}
                    disabled={!canAdjust(attrs, id, -1)}
                    onClick={() => adjust(id, -1)}
                  >
                    −
                  </button>
                  <span>{formatModifier(attrs[id])}</span>
                  <button
                    type="button"
                    aria-label={`Aumentar ${ATTRIBUTE_INFO[id].name}`}
                    disabled={!canAdjust(attrs, id, 1)}
                    onClick={() => adjust(id, 1)}
                  >
                    +
                  </button>
                </td>
                <td>{pointBuyCost(attrs[id])}</td>
                <td>{bonus === 0 ? '—' : formatModifier(bonus)}</td>
                <td>
                  <strong>{formatModifier(attrs[id] + bonus)}</strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button
        type="button"
        className="btn btn-small"
        onClick={() => onChange({ ...draft, baseAttributes: emptyAttributes() })}
      >
        Zerar
      </button>
    </div>
  );
}
