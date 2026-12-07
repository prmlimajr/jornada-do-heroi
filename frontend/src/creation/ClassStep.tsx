import { getPower, ATTRIBUTE_INFO, CLASSES, SKILLS, isLocked, unlockerOf } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import type { StepProps } from './CharacterCreation';

export function ClassStep({ draft, onChange }: StepProps) {
  const profile = useGameStore((s) => s.profile);
  const choose = (classId: string) => {
    if (classId === draft.classId) return;
    onChange({ ...draft, classId, classSkillChoices: [], extraSkillChoices: [] });
  };

  return (
    <div>
      <h2>Classe</h2>
      <div className="cards" role="radiogroup" aria-label="Classes">
        {CLASSES.map((cls) => {
          const locked = isLocked(profile, 'classe', cls.id);
          return (
            <button
              key={cls.id}
              type="button"
              role="radio"
              aria-checked={cls.id === draft.classId}
              className={`card ${cls.id === draft.classId ? 'selected' : ''}${locked ? ' locked' : ''}`}
              disabled={locked}
              onClick={() => choose(cls.id)}
            >
              <strong>{cls.name}</strong>
              {locked && (
                <span className="card-lock">
                  Bloqueada: libere no Legado ({unlockerOf('classe', cls.id)?.costs[0]} pontos)
                </span>
              )}
              <span className="card-tag">
                PV {cls.hp.initial} + Con (+{cls.hp.perLevel}/nível) · PM {cls.mpPerLevel}/nível ·{' '}
                {ATTRIBUTE_INFO[cls.keyAttribute].name}
              </span>
              <span>{cls.description}</span>
              <span className="card-trait">
                <em>Perícias:</em> {cls.skills.fixed.map((id) => SKILLS[id].name).join(', ')} +{' '}
                {cls.skills.choose.count} à escolha
              </span>
              {cls.features
                .filter((f) => f.level === 1)
                .map((feature) => getPower(feature.powerId))
                .map(
                  (power) =>
                    power && (
                      <span key={power.id} className="card-trait">
                        <em>{power.name}.</em> {power.description}
                      </span>
                    ),
                )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
