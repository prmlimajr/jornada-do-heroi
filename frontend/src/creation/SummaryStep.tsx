import { ADVENTURES, DUNGEON_ADVENTURE, WORLD_ADVENTURE, getClass, getRace } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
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
  const adventureId = useGameStore((s) => s.adventureId);
  const setAdventure = useGameStore((s) => s.setAdventure);
  const adventures = [
    {
      id: WORLD_ADVENTURE.id,
      name: WORLD_ADVENTURE.name,
      text:
        'O jogo completo: comece em Pedralva, aceite missões na taverna, explore masmorras, ' +
        'cure-se no templo, compre equipamento e viaje por 5 regiões até o nível 20.',
    },
    {
      id: ADVENTURES[0]!.adventure.id,
      name: ADVENTURES[0]!.adventure.name,
      text: 'Uma aventura curta, escrita à mão: o moleiro sumiu e o moinho brilha verde à noite.',
    },
    {
      id: DUNGEON_ADVENTURE.id,
      name: DUNGEON_ADVENTURE.name,
      text:
        'Uma masmorra nova a cada jornada: cripta, caverna ou covil de bandidos. Vencido o ' +
        'chefe, você pode sair vitorioso ou descer para outra, mais perigosa.',
    },
  ];

  return (
    <div>
      <h2>{draft.name.trim() || 'Herói sem nome'}</h2>
      <p>
        {race?.name ?? '?'} · {cls?.name ?? '?'} · nível 1
      </p>
      <h3>Aventura</h3>
      <div className="cards" role="radiogroup" aria-label="Aventura">
        {adventures.map((a) => (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={a.id === adventureId}
            className={`card ${a.id === adventureId ? 'selected' : ''}`}
            onClick={() => setAdventure(a.id)}
          >
            <strong>{a.name}</strong>
            <span>{a.text}</span>
          </button>
        ))}
      </div>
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
