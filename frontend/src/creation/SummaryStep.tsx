import { getClass, getRace } from '@jornada/engine';
import type { CharacterDraft, DraftErrors } from '@jornada/engine';

const STEP_NAMES: Record<keyof DraftErrors, string> = {
  name: 'Nome',
  race: 'Raça',
  class: 'Classe',
  attributes: 'Atributos',
  skills: 'Perícias',
};

export function SummaryStep({ draft, errors }: { draft: CharacterDraft; errors: DraftErrors }) {
  const race = getRace(draft.raceId);
  const cls = getClass(draft.classId);
  const problems = Object.entries(errors) as [keyof DraftErrors, string[]][];

  return (
    <div>
      <h2>{draft.name.trim() || 'Herói sem nome'}</h2>
      <p>
        {race?.name ?? '?'} · {cls?.name ?? '?'} · nível 1
      </p>
      {problems.length === 0 ? (
        <p className="muted">
          A ficha ao lado mostra como seu herói começa. Quando estiver pronto, parta em jornada.
        </p>
      ) : (
        <div className="hints">
          <p>Falta resolver:</p>
          <ul>
            {problems.flatMap(([step, messages]) =>
              messages.map((m) => (
                <li key={step + m}>
                  <strong>{STEP_NAMES[step]}:</strong> {m}
                </li>
              )),
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
