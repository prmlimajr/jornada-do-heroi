import {
  ATTRIBUTES,
  ATTRIBUTE_INFO,
  RACES,
  formatModifier,
  getRace,
  isLocked,
  unlockerOf,
} from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import type { AttributeId, Race } from '@jornada/engine';
import type { StepProps } from './CharacterCreation';

function bonusText(race: Race): string {
  const fixed = ATTRIBUTES.filter((id) => race.attributeBonus[id]).map(
    (id) => `${ATTRIBUTE_INFO[id].abbr} ${formatModifier(race.attributeBonus[id] ?? 0)}`,
  );
  if (race.freeAttributeBonus) {
    const { count, amount } = race.freeAttributeBonus;
    fixed.push(`+${amount} em ${count} atributos à escolha`);
  }
  return fixed.join(', ');
}

export function RaceStep({ draft, onChange }: StepProps) {
  const selected = getRace(draft.raceId);
  const profile = useGameStore((s) => s.profile);

  const choose = (raceId: string) => {
    if (raceId === draft.raceId) return;
    onChange({ ...draft, raceId, raceAttributeChoices: [], extraSkillChoices: [] });
  };

  const toggleAttribute = (id: AttributeId) => {
    const choices = draft.raceAttributeChoices;
    const next = choices.includes(id) ? choices.filter((c) => c !== id) : [...choices, id];
    onChange({ ...draft, raceAttributeChoices: next });
  };

  return (
    <div>
      <h2>Raça</h2>
      <div className="cards" role="radiogroup" aria-label="Raças">
        {RACES.map((race) => {
          const locked = isLocked(profile, 'raca', race.id);
          return (
            <button
              key={race.id}
              type="button"
              role="radio"
              aria-checked={race.id === draft.raceId}
              className={`card ${race.id === draft.raceId ? 'selected' : ''}${locked ? ' locked' : ''}`}
              disabled={locked}
              onClick={() => choose(race.id)}
            >
              <strong>{race.name}</strong>
              {locked && (
                <span className="card-lock">
                  Bloqueada: libere no Legado ({unlockerOf('raca', race.id)?.costs[0]} pontos)
                </span>
              )}
              <span className="card-tag">{bonusText(race)}</span>
              <span>{race.description}</span>
              {race.traits.map((trait) => (
                <span key={trait.id} className="card-trait">
                  <em>{trait.name}.</em> {trait.description}
                </span>
              ))}
            </button>
          );
        })}
      </div>

      {selected?.freeAttributeBonus && (
        <fieldset className="choice-group">
          <legend>
            Escolha {selected.freeAttributeBonus.count} atributos para receber +
            {selected.freeAttributeBonus.amount} ({draft.raceAttributeChoices.length}/
            {selected.freeAttributeBonus.count})
          </legend>
          {ATTRIBUTES.map((id) => {
            const checked = draft.raceAttributeChoices.includes(id);
            const full = draft.raceAttributeChoices.length >= selected.freeAttributeBonus!.count;
            return (
              <label key={id} className="check">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && full}
                  onChange={() => toggleAttribute(id)}
                />
                {ATTRIBUTE_INFO[id].name}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
