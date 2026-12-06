import { SKILLS, SKILL_IDS, extraSkillCount, getClass, getRace } from '@jornada/engine';
import type { SkillId } from '@jornada/engine';
import type { StepProps } from './CharacterCreation';

const toggle = (list: SkillId[], id: SkillId) =>
  list.includes(id) ? list.filter((s) => s !== id) : [...list, id];

const skillLabel = (id: SkillId) => `${SKILLS[id].name}`;

export function SkillsStep({ draft, onChange }: StepProps) {
  const race = getRace(draft.raceId);
  const cls = getClass(draft.classId);
  if (!race || !cls) return <p>Escolha raça e classe primeiro.</p>;

  const { fixed, choose } = cls.skills;
  const picks = draft.classSkillChoices;
  const extraCount = extraSkillCount(race);
  const extras = draft.extraSkillChoices;
  const taken = new Set<SkillId>([...fixed, ...picks]);

  const toggleClassSkill = (id: SkillId) => {
    const next = toggle(picks, id);
    // Se a perícia virou "da classe", ela deixa de poder ser a extra.
    onChange({
      ...draft,
      classSkillChoices: next,
      extraSkillChoices: extras.filter((e) => !next.includes(e)),
    });
  };

  return (
    <div>
      <h2>Perícias</h2>
      <p className="muted">
        Perícias treinadas recebem +2 nos testes. O {cls.name} já sabe{' '}
        {fixed.map(skillLabel).join(' e ')}.
      </p>

      <fieldset className="choice-group">
        <legend>
          Perícias do {cls.name} ({picks.length}/{choose.count})
        </legend>
        {choose.options.map((id) => {
          const checked = picks.includes(id);
          return (
            <label key={id} className="check">
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && picks.length >= choose.count}
                onChange={() => toggleClassSkill(id)}
              />
              {skillLabel(id)}
            </label>
          );
        })}
      </fieldset>

      {extraCount > 0 && (
        <fieldset className="choice-group">
          <legend>
            Perícia extra de {race.name} ({extras.length}/{extraCount})
          </legend>
          {SKILL_IDS.filter((id) => !taken.has(id)).map((id) => {
            const checked = extras.includes(id);
            return (
              <label key={id} className="check">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && extras.length >= extraCount}
                  onChange={() => onChange({ ...draft, extraSkillChoices: toggle(extras, id) })}
                />
                {skillLabel(id)}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
