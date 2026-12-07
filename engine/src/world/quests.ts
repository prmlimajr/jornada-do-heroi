import { getTheme } from '../content/dungeons';
import { QUEST_OBJECTS, QUEST_TEMPLATES, QUEST_WEIGHTS } from '../content/world/quests';
import { requireRegion } from '../content/world/regions';
import type { Combatant } from '../combat/types';
import type { Rng } from '../core/rng';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { scaledGold } from '../meta/difficulty';
import { dungeonName, questFlag, weighted } from './dungeon/generate';
import { midSentence, withPreposition } from './dungeon/text';
import type { Quest, QuestKind, Region } from './types';

/** Missões aceitas ao mesmo tempo, no máximo. */
export const MAX_QUESTS = 3;
/** Missões no quadro de cada taverna. */
export const OFFER_COUNT = 3;

/**
 * ND das masmorras e missões da região para o herói: um abaixo do nível (a masmorra inteira
 * desgasta mais que um combate só), dentro da faixa da região.
 */
export function regionNd(region: Region, level: number): number {
  return Math.max(region.levels[0], Math.min(region.levels[1], level - 1));
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = vars[key.toLowerCase()] ?? `{${key}}`;
    return key.charAt(0) === key.charAt(0).toUpperCase() ? capitalize(value) : value;
  });
}

function questKinds(region: Region): QuestKind[] {
  const kinds: QuestKind[] = ['limpar', 'recuperar'];
  if (region.hunts.length > 0) kinds.push('cacar');
  if (region.neighbors.length > 0) kinds.push('entregar');
  return kinds;
}

/** Sorteia uma missão para o quadro da taverna da região atual. */
function makeQuest(state: GameState, region: Region, rng: Rng): Quest {
  const world = state.world!;
  const kind = weighted(questKinds(region), (k) => QUEST_WEIGHTS[k], rng);
  const giver = rng.pick(region.givers);
  let nd = regionNd(region, state.character.level);
  const vars: Record<string, string> = { quem: giver };
  const quest: Omit<Quest, 'title' | 'text'> = {
    id: `q${world.nextQuest++}`,
    kind,
    giver,
    regionId: region.id,
    nd,
    reward: { gold: 0, xp: 0 },
    progress: 0,
    goal: 1,
    done: false,
  };

  if (kind === 'limpar' || kind === 'recuperar') {
    const where = rng.pick(region.dungeons);
    const theme = getTheme(where.theme);
    if (!theme) throw new Error(`Tema de masmorra desconhecido na região: ${where.theme}`);
    const name = dungeonName(theme, rng);
    quest.dungeon = { seed: rng.int(0, 2 ** 31 - 2), theme: theme.id, name };
    vars.local = midSentence(name);
    vars.de_local = withPreposition('de', midSentence(name));
    vars.em_local = withPreposition('em', midSentence(name));
    if (kind === 'recuperar') {
      const object = rng.pick(QUEST_OBJECTS);
      quest.dungeon.object = object;
      vars.objeto = object;
      vars.de_objeto = withPreposition('de', object);
    }
    quest.reward = { gold: (30 + rng.int(0, 10)) * nd, xp: 25 * nd };
  } else if (kind === 'cacar') {
    const hunt = rng.pick(region.hunts);
    quest.hunt = hunt;
    quest.goal = rng.int(3, 5);
    vars.bichos = hunt.label;
    vars.n = String(quest.goal);
    quest.reward = { gold: (15 + rng.int(0, 5)) * nd, xp: 15 * nd };
  } else {
    const to = requireRegion(rng.pick(region.neighbors));
    // Entregar numa região mais perigosa paga como missão de lá.
    nd = Math.max(nd, to.levels[0]);
    quest.nd = nd;
    quest.deliverTo = to.id;
    vars.cidade = to.city.name;
    quest.reward = { gold: (20 + rng.int(0, 5)) * nd, xp: 15 * nd };
  }

  const template = rng.pick(QUEST_TEMPLATES[kind]);
  return { ...quest, title: fill(template.title, vars), text: fill(template.text, vars) };
}

export function generateOffers(state: GameState, rng: Rng): Quest[] {
  const region = requireRegion(state.world!.regionId);
  return Array.from({ length: OFFER_COUNT }, () => makeQuest(state, region, rng));
}

function complete(quest: Quest, events: GameEvent[]): void {
  quest.done = true;
  quest.progress = quest.goal;
  events.push({ type: 'quest', change: 'done', title: quest.title });
}

/** Confere se as missões ligadas à masmorra atual foram cumpridas. Roda ao fim de cada `step`. */
export function updateQuests(state: GameState, events: GameEvent[]): void {
  const dungeon = state.dungeon;
  const quest = dungeon?.quest && state.world?.quests.find((q) => q.id === dungeon.quest!.id);
  if (!dungeon || !quest || quest.done) return;
  const boss = dungeon.rooms.find((r) => r.kind === 'chefe');
  const cleared = !!boss?.clearFlag && (state.flags[boss.clearFlag] ?? 0) > 0;
  const found = (state.flags[questFlag(dungeon.id)] ?? 0) > 0;
  if ((quest.kind === 'limpar' && cleared) || (quest.kind === 'recuperar' && found)) {
    complete(quest, events);
  }
}

/** Inimigos derrubados contam para as missões de caça. */
export function countKills(state: GameState, enemies: readonly Combatant[], events: GameEvent[]) {
  for (const quest of state.world?.quests ?? []) {
    if (quest.done || !quest.hunt) continue;
    const kills = enemies.filter(
      (e) => e.hp <= 0 && quest.hunt!.monsters.includes(e.monsterId),
    ).length;
    if (kills === 0) continue;
    quest.progress = Math.min(quest.goal, quest.progress + kills);
    if (quest.progress >= quest.goal) complete(quest, events);
    else {
      events.push({
        type: 'quest',
        change: 'progress',
        title: quest.title,
        progress: quest.progress,
        goal: quest.goal,
      });
    }
  }
}

/** Entregas para a região onde o herói acabou de chegar ficam cumpridas. */
export function deliverQuests(state: GameState, regionId: string, events: GameEvent[]): void {
  for (const quest of state.world?.quests ?? []) {
    if (!quest.done && quest.deliverTo === regionId) complete(quest, events);
  }
}

/** Aceitar do quadro, desistir ou receber a recompensa. Lança Error se não der. */
export function questAction(
  state: GameState,
  action: 'accept' | 'abandon' | 'claim',
  questId: string,
  events: GameEvent[],
): void {
  const world = state.world;
  if (!world) throw new Error('Missões só existem na jornada pelo mundo.');
  if (action === 'accept') {
    const offer = world.offers.find((q) => q.id === questId);
    if (!offer) throw new Error('Essa missão não está mais no quadro.');
    if (world.quests.length >= MAX_QUESTS) throw new Error('Missões demais ao mesmo tempo.');
    world.offers = world.offers.filter((q) => q !== offer);
    world.quests.push(offer);
    events.push({ type: 'quest', change: 'accepted', title: offer.title });
    return;
  }
  const quest = world.quests.find((q) => q.id === questId);
  if (!quest) throw new Error('Missão desconhecida.');
  world.quests = world.quests.filter((q) => q !== quest);
  if (action === 'abandon') {
    events.push({ type: 'quest', change: 'abandoned', title: quest.title });
    return;
  }
  if (!quest.done) throw new Error('A missão ainda não foi cumprida.');
  world.questsDone += 1;
  events.push({ type: 'quest', change: 'claimed', title: quest.title });
  state.gold += scaledGold(state, quest.reward.gold);
  events.push({ type: 'gold', amount: quest.reward.gold, total: state.gold });
  state.xp += quest.reward.xp;
  events.push({ type: 'xp', amount: quest.reward.xp, total: state.xp });
}
