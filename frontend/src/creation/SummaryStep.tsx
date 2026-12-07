import {
  ADVENTURES,
  DIFFICULTIES,
  DIFFICULTY_IDS,
  DUNGEON_ADVENTURE,
  WORLD_ADVENTURE,
  canUseHeirlooms,
  getClass,
  getItem,
  getRace,
  isLocked,
  itemLabel,
  startingBonuses,
  unlockerOf,
} from '@jornada/engine';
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
  const difficulty = useGameStore((s) => s.difficulty);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const heirloomId = useGameStore((s) => s.heirloomId);
  const setHeirloom = useGameStore((s) => s.setHeirloom);
  const profile = useGameStore((s) => s.profile);
  const bonuses = startingBonuses(profile);
  const heirlooms = canUseHeirlooms(profile) ? (profile?.heirlooms ?? []) : [];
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
      <h3>Dificuldade</h3>
      <div className="cards" role="radiogroup" aria-label="Dificuldade">
        {DIFFICULTY_IDS.map((id) => {
          const rules = DIFFICULTIES[id];
          const locked = isLocked(profile, 'dificuldade', id);
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={id === difficulty}
              disabled={locked}
              className={`card ${id === difficulty ? 'selected' : ''}${locked ? ' locked' : ''}`}
              onClick={() => setDifficulty(id)}
            >
              <strong>{rules.label}</strong>
              {locked && (
                <span className="card-lock">
                  Bloqueada: libere no Legado ({unlockerOf('dificuldade', id)?.costs[0]} pontos)
                </span>
              )}
              <span>{rules.description}</span>
            </button>
          );
        })}
      </div>
      {(bonuses.gold > 0 || bonuses.potions > 0) && (
        <p className="muted">
          Legado da família: +{bonuses.gold} PO
          {bonuses.potions > 0 && ` e +${bonuses.potions} poção(ões) de cura`} no início.
        </p>
      )}
      {heirlooms.length > 0 && (
        <>
          <h3>Cofre da família</h3>
          <div className="cards" role="radiogroup" aria-label="Herança">
            <button
              type="button"
              role="radio"
              aria-checked={heirloomId === null}
              className={`card ${heirloomId === null ? 'selected' : ''}`}
              onClick={() => setHeirloom(null)}
            >
              <strong>Nada</strong>
              <span>Guarde as heranças para outro herói.</span>
            </button>
            {heirlooms.map((h) => {
              const item = getItem(h.itemId);
              return (
                <button
                  key={h.id}
                  type="button"
                  role="radio"
                  aria-checked={heirloomId === h.id}
                  className={`card ${heirloomId === h.id ? 'selected' : ''}`}
                  onClick={() => setHeirloom(h.id)}
                >
                  <strong>{item ? itemLabel(item) : h.itemId}</strong>
                  <span>Herança de {h.heroName}. Sai do cofre quando o novo herói a leva.</span>
                </button>
              );
            })}
          </div>
        </>
      )}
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
