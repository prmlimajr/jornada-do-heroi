import {
  ATTRIBUTES,
  ATTRIBUTE_INFO,
  EQUIPMENT_SLOTS,
  SKILLS,
  deriveStats,
  formatModifier,
  getClass,
  getItem,
  getRace,
  heroPowers,
  xpForLevel,
} from '@jornada/engine';
import type { Character } from '@jornada/engine';

interface Props {
  character: Character | null;
  /** Ficha provisória, mostrada durante a criação. */
  preview?: boolean;
  xp?: number;
  gold?: number;
  /** Dentro de outro painel (as abas do jogo): sem a moldura própria. */
  embedded?: boolean;
}

export function CharacterSheet({ character, preview = false, xp, gold, embedded = false }: Props) {
  const Frame = embedded ? 'div' : 'aside';
  const nextXp = character ? xpForLevel(character.level + 1) : null;
  if (!character) {
    return (
      <aside className="sheet" aria-label="Ficha do personagem">
        <h2>Ficha</h2>
        <p className="muted">Escolha raça e classe para ver a ficha.</p>
      </aside>
    );
  }

  const race = getRace(character.raceId);
  const cls = getClass(character.classId);
  const stats = deriveStats(character);
  const hp = preview ? stats.maxHp : character.hp;
  const mp = preview ? stats.maxMp : character.mp;

  const equipped = EQUIPMENT_SLOTS.map((slot) => character.equipment[slot])
    .filter((id): id is string => id !== null)
    .map((id) => getItem(id)?.name ?? id);

  return (
    <Frame className={embedded ? 'sheet-body' : 'sheet'} aria-label="Ficha do personagem">
      <h2>{character.name.trim() || 'Herói sem nome'}</h2>
      <p className="muted">
        {race?.name} · {cls?.name} · nível {character.level}
        {preview && ' (prévia)'}
      </p>

      <dl className="stats">
        <dt>PV</dt>
        <dd className={hp <= stats.maxHp / 4 ? 'low' : ''}>
          {hp} / {stats.maxHp}
        </dd>
        <dt>PM</dt>
        <dd className={mp === 0 && stats.maxMp > 0 ? 'low' : ''}>
          {mp} / {stats.maxMp}
        </dd>
        <dt>Defesa</dt>
        <dd>{stats.defense}</dd>
        {xp !== undefined && (
          <>
            <dt>XP</dt>
            <dd>
              {xp}
              {nextXp !== null && <span className="muted"> / {nextXp}</span>}
            </dd>
          </>
        )}
        {gold !== undefined && (
          <>
            <dt>Ouro</dt>
            <dd>{gold}</dd>
          </>
        )}
      </dl>

      <h3>Atributos</h3>
      <ul className="attr-grid">
        {ATTRIBUTES.map((id) => (
          <li key={id} title={ATTRIBUTE_INFO[id].name}>
            <span>{ATTRIBUTE_INFO[id].abbr}</span>
            <strong>{formatModifier(stats.attributes[id])}</strong>
          </li>
        ))}
      </ul>

      <h3>Perícias treinadas</h3>
      {character.trainedSkills.length === 0 ? (
        <p className="muted">Nenhuma ainda.</p>
      ) : (
        <ul className="skill-list">
          {character.trainedSkills.map((id) => (
            <li key={id}>
              <span>{SKILLS[id].name}</span>
              <strong>{formatModifier(stats.skills[id])}</strong>
            </li>
          ))}
        </ul>
      )}

      <h3>Equipamento</h3>
      <p className="equip-summary">{equipped.length ? equipped.join(', ') : 'Nenhum.'}</p>

      <h3>Habilidades</h3>
      <ul className="ability-list">
        {race?.traits.map((t) => (
          <li key={t.id} title={t.description}>
            {t.name}
          </li>
        ))}
        {heroPowers(character)
          .filter((p) => p.source !== 'raca')
          .map((p) => (
            <li key={p.id} title={p.description}>
              {p.name}
            </li>
          ))}
      </ul>
    </Frame>
  );
}
