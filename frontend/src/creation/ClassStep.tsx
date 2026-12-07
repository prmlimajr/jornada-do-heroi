import { getPower, ATTRIBUTE_INFO, CLASSES, SKILLS } from '@jornada/engine';
import type { StepProps } from './CharacterCreation';

export function ClassStep({ draft, onChange }: StepProps) {
  const choose = (classId: string) => {
    if (classId === draft.classId) return;
    onChange({ ...draft, classId, classSkillChoices: [], extraSkillChoices: [] });
  };

  return (
    <div>
      <h2>Classe</h2>
      <div className="cards" role="radiogroup" aria-label="Classes">
        {CLASSES.map((cls) => (
          <button
            key={cls.id}
            type="button"
            role="radio"
            aria-checked={cls.id === draft.classId}
            className={`card ${cls.id === draft.classId ? 'selected' : ''}`}
            onClick={() => choose(cls.id)}
          >
            <strong>{cls.name}</strong>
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
        ))}
      </div>
    </div>
  );
}
