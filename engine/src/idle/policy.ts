/**
 * Política do idle: a partir do estado (e dos ajustes), escolhe a próxima ação ou pausa e
 * devolve a vez ao jogador. Não guarda memória: a mesma jornada salva, carregada em outra
 * máquina, toma a mesma decisão.
 *
 * O idle cuida do "grind" (cidade, masmorras geradas, estrada e combate). Pausa em cenas
 * marcadas `important`, em cenas escritas à mão, na escolha de nível (se não for automática),
 * ao ficar pronto para a próxima região (se a viagem não for automática) e antes de qualquer
 * escolha que encerre a jornada.
 */
import { maxHp } from '../character/derive';
import { simpleCombatPolicy } from '../combat/policy';
import { getItem } from '../content/items';
import { allActions, availableActions, findScene } from '../game/step';
import type { GameState, PlayerAction } from '../game/state';
import { isCityScene } from '../world/city';
import { cityChoice, roadChoice } from './city';
import { dungeonChoice } from './dungeon';
import { bestEquipUpgrade } from './gear';
import { levelUpAction } from './powers';
import { IDLE_PROFILES, type IdleDecision, type IdlePauseReason, type IdleSettings } from './types';

/** Marca de cena que pausa o idle. */
export const IMPORTANT_TAG = 'important';

export const PAUSE_TEXT: Record<IdlePauseReason, string> = {
  fim: 'A jornada terminou.',
  importante: 'Uma decisão importante: a escolha é sua.',
  nivel: 'Subiu de nível! Escolha o poder (ou ligue "escolher poderes sozinho").',
  regiao:
    'O herói já tem nível para a próxima região. Viaje quando quiser (ou ligue "viajar sozinho").',
  saida: 'Sair daqui encerra a jornada: a decisão é sua.',
  perigo: 'A próxima luta podia ser a última: o herói parou para esperar você.',
  travado: 'O herói não sabe o que fazer aqui sozinho.',
};

const pause = (reason: IdlePauseReason): IdleDecision => ({
  kind: 'pause',
  reason,
  text: PAUSE_TEXT[reason],
});

function act(state: GameState, id: string): IdleDecision {
  const view = allActions(state).find((a) => a.id === id && !a.locked);
  if (!view) return pause('travado');
  return { kind: 'act', action: view.action, label: view.label };
}

function labelFor(state: GameState, action: PlayerAction): string {
  const same = (a: PlayerAction) => JSON.stringify(a) === JSON.stringify(action);
  return allActions(state).find((a) => same(a.action))?.label ?? action.type;
}

/** Poção de cura mais fraca que ainda cura (guarda as fortes para o combate). */
function potionId(state: GameState): string | null {
  const potions = state.character.inventory
    .map((s) => getItem(s.itemId))
    .filter((i) => i?.category === 'consumivel' && i.effects.some((e) => e.type === 'heal'));
  potions.sort((a, b) => a!.price - b!.price);
  return potions[0]?.id ?? null;
}

export function idleDecision(state: GameState, settings: IdleSettings): IdleDecision {
  if (state.status !== 'playing') return pause('fim');
  const profile = IDLE_PROFILES[settings.style];

  if (state.combat) {
    const action = simpleCombatPolicy(state, {
      fleeBelow: profile.fleeBelow,
      healBelow: profile.potionBelow,
    });
    return { kind: 'act', action, label: labelFor(state, action) };
  }

  if (state.pendingChoices.length > 0) {
    const action = settings.autoLevelUp ? levelUpAction(state) : null;
    if (!action) return pause('nivel');
    return { kind: 'act', action, label: labelFor(state, action) };
  }

  const scene = findScene(state, state.sceneId);
  if (scene?.tags?.includes(IMPORTANT_TAG)) return pause('importante');

  // Fora de combate: equipa o que for melhor e bebe poção se estiver ferido.
  const upgrade = bestEquipUpgrade(state.character);
  if (upgrade) return act(state, `item:equip:${upgrade}`);
  const hero = state.character;
  const inCity = isCityScene(state.sceneId);
  if (!inCity && hero.hp < maxHp(hero) * profile.potionBelow) {
    const potion = potionId(state);
    if (potion) return act(state, `item:use:${potion}`);
  }

  if (inCity) {
    const city = cityChoice(state, settings);
    return 'pause' in city ? pause(city.pause) : act(state, city.choice);
  }

  if (state.dungeon?.scenes[state.sceneId]) return dungeonDecision(state, settings);

  if (state.world?.road?.scenes[state.sceneId]) {
    const id = roadChoice(state, settings);
    return id ? act(state, id) : pause('travado');
  }

  // Cena escrita à mão (a Cripta do Moinho): as escolhas são do jogador.
  return availableActions(state).length > 0 ? pause('importante') : pause('travado');
}

function dungeonDecision(state: GameState, settings: IdleSettings): IdleDecision {
  const profile = IDLE_PROFILES[settings.style];
  const id = dungeonChoice(state, {
    wantDeeper: profile.descend,
    retreatBelow: profile.retreatBelow,
  });
  // Fora do mundo, sair da masmorra encerra a jornada: isso é com o jogador.
  if (!state.world && id === 'sair') return pause('saida');
  return act(state, id);
}
