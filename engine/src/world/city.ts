import { getItem } from '../content/items';
import { getRegion, requireRegion } from '../content/world/regions';
import { getTheme } from '../content/dungeons';
import { Rng, createRngState } from '../core/rng';
import type { GameState } from '../game/state';
import { maxHp, maxMp } from '../character/derive';
import type { Choice, Effect, Scene } from '../scenes/types';
import { buildEncounter, COMBAT_BUDGET, describeEnemies } from './dungeon/generate';
import { itemLabel } from '../items/inventory';
import { midSentence } from './dungeon/text';
import { MAX_QUESTS, regionNd } from './quests';
import { sellPrice, sellableCount } from './shop';
import type { Quest, Region } from './types';

/**
 * Cenas da cidade de cada região. Não ficam no save: são montadas na hora a partir do estado
 * (estoque da loja, inventário, missões), então sempre mostram a situação atual.
 *
 *   cidade.<região>            praça
 *   cidade.<região>.loja       comprar e vender
 *   cidade.<região>.taverna    boatos e missões
 *   cidade.<região>.templo     cura paga
 *   cidade.<região>.portao     expedições: masmorras e caçadas
 *   cidade.<região>.estradas   viagem para as regiões vizinhas
 */
export const cityId = (regionId: string, place?: string) =>
  place ? `cidade.${regionId}.${place}` : `cidade.${regionId}`;

export const CITY_PLACES = ['loja', 'taverna', 'templo', 'portao', 'estradas'] as const;
type Place = (typeof CITY_PLACES)[number];

/** Preço da cura completa no templo: 5 PO por nível do herói. */
export const templeCost = (level: number) => 5 * level;

const back = (region: Region): Choice => ({
  id: 'voltar',
  label: 'Voltar à praça',
  success: { next: cityId(region.id) },
});

const rewardText = (q: Quest) => `${q.reward.gold} PO, ${q.reward.xp} XP`;

export function isCityScene(id: string): boolean {
  return id.startsWith('cidade.');
}

/** Monta a cena da cidade pedida, ou undefined se o id não é de cidade (ou não há mundo). */
export function cityScene(id: string, state: GameState): Scene | undefined {
  if (!state.world || !isCityScene(id)) return undefined;
  const [, regionId, place, ...rest] = id.split('.');
  const region = getRegion(regionId ?? '');
  if (!region || rest.length > 0) return undefined;
  if (place === undefined) return square(region, state);
  if (!(CITY_PLACES as readonly string[]).includes(place)) return undefined;
  const builders: Record<Place, (r: Region, s: GameState) => Scene> = {
    loja: shop,
    taverna: tavern,
    templo: temple,
    portao: gate,
    estradas: roads,
  };
  return { ...builders[place as Place](region, state), id };
}

function square(region: Region, state: GameState): Scene {
  const world = state.world!;
  const arriving = !world.inCity;
  const first = !world.visited.includes(region.id);
  const text = arriving
    ? first
      ? region.city.arrival
      : `Você chega de volta a ${region.city.name}. ${region.city.square}`
    : region.city.square;
  const done = world.quests.filter((q) => q.done).length;
  const onEnter: Effect[] = arriving ? [{ type: 'arrive', regionId: region.id }] : [];
  return {
    id: cityId(region.id),
    tags: ['cidade', 'praca'],
    text,
    onEnter,
    choices: [
      {
        id: 'portao',
        label: 'Ir ao portão e partir em expedição',
        success: { next: cityId(region.id, 'portao') },
      },
      {
        id: 'taverna',
        label: done > 0 ? `Ir à taverna (${done} missão cumprida para entregar)` : 'Ir à taverna',
        success: { next: cityId(region.id, 'taverna') },
      },
      { id: 'loja', label: 'Ir à loja', success: { next: cityId(region.id, 'loja') } },
      { id: 'templo', label: 'Ir ao templo', success: { next: cityId(region.id, 'templo') } },
      {
        id: 'estradas',
        label: 'Pegar a estrada para outra região',
        success: { next: cityId(region.id, 'estradas') },
      },
      {
        id: 'aposentar',
        label: 'Pendurar as armas e encerrar a jornada',
        success: {
          text: `Você guarda as armas, aluga uma casa em ${region.city.name} e vira história de taverna.`,
          effects: [{ type: 'endAdventure', result: 'victory' }],
        },
      },
    ],
  };
}

function shop(region: Region, state: GameState): Scene {
  const buy: Choice[] = region.shop.flatMap((itemId) => {
    const item = getItem(itemId);
    if (!item) return [];
    return [
      {
        id: `comprar:${itemId}`,
        label: `Comprar ${itemLabel(item)} (${item.price} PO)`,
        requires: [{ type: 'gold', amount: item.price }],
        lockedLabel: `Comprar ${itemLabel(item)} (${item.price} PO, falta ouro)`,
        success: { effects: [{ type: 'buy', itemId, price: item.price }] },
      },
    ];
  });
  const sell: Choice[] = state.character.inventory.flatMap(({ itemId, qty }) => {
    const item = getItem(itemId);
    const count = sellableCount(state, itemId);
    if (!item || count <= 0 || sellPrice(item) <= 0) return [];
    return [
      {
        id: `vender:${itemId}`,
        label: `Vender ${itemLabel(item)} (${sellPrice(item)} PO${qty > 1 ? `, você tem ${qty}` : ''})`,
        success: { effects: [{ type: 'sell', itemId, price: sellPrice(item) }] },
      },
    ];
  });
  return {
    id: cityId(region.id, 'loja'),
    tags: ['cidade', 'loja'],
    text: `${region.city.shop} Você tem ${state.gold} peças de ouro.`,
    choices: [...buy, ...sell, back(region)],
  };
}

/** Descanso grátis no palheiro da taverna: recupera até metade dos PV e dos PM. */
function haystack(state: GameState): Choice[] {
  const c = state.character;
  const hp = Math.ceil(maxHp(c) / 2) - c.hp;
  const mp = Math.ceil(maxMp(c) / 2) - c.mp;
  if (hp <= 0 && mp <= 0) return [];
  const effects: Effect[] = [];
  if (hp > 0) effects.push({ type: 'heal', dice: String(hp) });
  if (mp > 0) effects.push({ type: 'restoreMp', dice: String(mp) });
  return [
    {
      id: 'palheiro',
      label: 'Dormir de graça no palheiro dos fundos (até metade dos PV e PM)',
      success: {
        text: 'O taverneiro aponta o palheiro com o queixo. Não é uma cama, mas é um teto. Você acorda dolorido, só que inteiro o bastante para seguir.',
        effects,
      },
    },
  ];
}

function tavern(region: Region, state: GameState): Scene {
  const world = state.world!;
  const rumor = region.rumors[state.turn % region.rumors.length]!;
  const full = world.quests.length >= MAX_QUESTS;
  const board = world.offers.map((q) => `• ${q.title} (${rewardText(q)}): ${q.text}`);
  const lines = [
    region.city.tavern,
    board.length > 0
      ? `No quadro de pedidos:\n${board.join('\n')}`
      : 'O quadro de pedidos está vazio.',
  ];
  if (full && board.length > 0) {
    lines.push(`Você já tem ${MAX_QUESTS} missões. Entregue ou desista de uma para aceitar outra.`);
  }
  const claim: Choice[] = world.quests
    .filter((q) => q.done)
    .map((q) => ({
      id: `entregar:${q.id}`,
      label: `Entregar: ${q.title} (${rewardText(q)})`,
      success: {
        text: `${capitalize(q.giver)} cumpre o prometido e paga o combinado.`,
        effects: [{ type: 'quest', action: 'claim', questId: q.id }],
      },
    }));
  const accept: Choice[] = full
    ? []
    : world.offers.map((q) => ({
        id: `aceitar:${q.id}`,
        label: `Aceitar: ${q.title} (${rewardText(q)})`,
        success: { effects: [{ type: 'quest', action: 'accept', questId: q.id }] },
      }));
  const abandon: Choice[] = world.quests
    .filter((q) => !q.done)
    .map((q) => ({
      id: `desistir:${q.id}`,
      label: `Desistir: ${q.title}`,
      success: { effects: [{ type: 'quest', action: 'abandon', questId: q.id }] },
    }));
  return {
    id: cityId(region.id, 'taverna'),
    tags: ['cidade', 'taverna'],
    text: lines.join('\n\n'),
    choices: [
      ...claim,
      ...accept,
      { id: 'boatos', label: 'Ouvir as conversas das mesas', success: { text: `"${rumor}"` } },
      ...haystack(state),
      ...abandon,
      back(region),
    ],
  };
}

function temple(region: Region, state: GameState): Scene {
  const c = state.character;
  const cost = templeCost(c.level);
  const hurt = c.hp < maxHp(c) || c.mp < maxMp(c);
  return {
    id: cityId(region.id, 'templo'),
    tags: ['cidade', 'templo'],
    text: `${region.city.temple}${hurt ? '' : ' Você está inteiro; não há o que curar.'}`,
    choices: [
      {
        id: 'cura',
        label: `Pedir a cura completa (${cost} PO)`,
        requires: [{ type: 'gold', amount: cost }],
        lockedLabel: `Pedir a cura completa (${cost} PO, falta ouro)`,
        success: {
          text: 'Mãos quentes, uma oração baixa e o cheiro de incenso. As feridas fecham e o cansaço vai embora.',
          effects: [
            { type: 'addGold', amount: -cost },
            { type: 'heal', dice: 'full' },
            { type: 'restoreMp', dice: 'full' },
          ],
        },
      },
      back(region),
    ],
  };
}

/** Encontro de uma caçada, sempre o mesmo para o mesmo estado (sem gastar o RNG da jornada). */
function huntEncounter(quest: Quest, state: GameState) {
  const seed = `${quest.id}:${quest.progress}:${state.turn}`;
  const rng = new Rng(createRngState(seed));
  const budget = quest.nd * COMBAT_BUDGET * rng.pick([0.75, 1]);
  const monsters = quest.hunt!.monsters.map((id) => ({ id }));
  return buildEncounter(monsters, budget, rng, null);
}

function gate(region: Region, state: GameState): Scene {
  const world = state.world!;
  const nd = regionNd(region, state.character.level);
  const here = world.quests.filter((q) => !q.done && q.regionId === region.id);
  const portao = cityId(region.id, 'portao');
  const missions: Choice[] = here.flatMap((q): Choice[] => {
    if (q.dungeon) {
      const theme = getTheme(q.dungeon.theme);
      return [
        {
          id: `missao:${q.id}`,
          label: `Ir até ${midSentence(q.dungeon.name)}${theme ? ` (${theme.label.toLowerCase()}, ND ${q.nd})` : ''}: ${q.title}`,
          success: { dungeon: { quest: q.id } },
        },
      ];
    }
    if (q.hunt) {
      const enemies = huntEncounter(q, state);
      return [
        {
          id: `cacar:${q.id}`,
          label: `Caçar ${q.hunt.label} nos arredores (${q.progress} de ${q.goal})`,
          success: {
            text: `Depois de horas seguindo rastros, você encontra ${describeEnemies(enemies)}.`,
            combat: {
              enemies,
              victory: { next: portao },
              fled: { text: 'Você corre de volta para a segurança dos muros.', next: portao },
            },
          },
        },
      ];
    }
    return [];
  });
  const elsewhere = world.quests.filter((q) => !q.done && q.regionId !== region.id && !q.deliverTo);
  const note = elsewhere.length
    ? ` Missões de outras regiões só podem ser feitas lá: ${elsewhere.map((q) => q.title).join('; ')}.`
    : '';
  return {
    id: portao,
    tags: ['cidade', 'portao'],
    text: `${region.city.gate}${note}`,
    choices: [
      ...missions,
      {
        id: 'explorar',
        label: `Procurar uma masmorra nos arredores (ND ${nd})`,
        success: {
          text: 'Você segue boatos e trilhas até encontrar uma entrada que ninguém explorou.',
          dungeon: {},
        },
      },
      back(region),
    ],
  };
}

function roads(region: Region, state: GameState): Scene {
  const level = state.character.level;
  const choices: Choice[] = region.neighbors.map((id) => {
    const to = requireRegion(id);
    const [min, max] = to.levels;
    const danger = level < min ? ' — perigoso para o seu nível' : '';
    return {
      id: `viajar:${id}`,
      label: `Viajar para ${to.name}, cidade de ${to.city.name} (níveis ${min} a ${max})${danger}`,
      success: { travel: id },
    };
  });
  return {
    id: cityId(region.id, 'estradas'),
    tags: ['cidade', 'estradas'],
    text: region.city.roads,
    choices: [...choices, back(region)],
  };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
