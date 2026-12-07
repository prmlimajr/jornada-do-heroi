import type { DungeonEvent, RoomContext } from '../../world/dungeon/context';
import { DAMAGE_TYPE_NAMES } from '../../combat/types';
import { requireItem } from '../items';

/**
 * Eventos aleatórios de masmorra. Cada sala do tipo "evento" sorteia um daqui pelo peso.
 * Evento novo: escreva o `build` (texto e escolhas) e inclua na lista. O validador de
 * masmorras (1000 seeds nos testes) confere as cenas geradas.
 */

/** Preço de um item no mercador errante: o da loja + 25%, arredondado. */
const wanderingPrice = (itemId: string) => Math.ceil(requireItem(itemId).price * 1.25);

function bossHint(ctx: RoomContext): string {
  const { boss } = ctx;
  const weakness = boss.weaknesses?.[0];
  const who = `${boss.article === 'a' ? 'uma' : 'um'} ${boss.name}`;
  if (weakness) {
    return `"Lá no fundo mora ${who}. Dizem que não aguenta ${DAMAGE_TYPE_NAMES[weakness]}."`;
  }
  return `"Lá no fundo mora ${who}. Vá preparado, ou nem vá."`;
}

export const DUNGEON_EVENTS: readonly DungeonEvent[] = [
  {
    id: 'mercador-errante',
    weight: 3,
    build: (ctx) => {
      const potion = wanderingPrice('pocao-de-cura');
      const tonic = wanderingPrice('tonico-arcano');
      return {
        text:
          'Um mercador baixinho, de mochila do tamanho de um armário, acampou aqui dentro. ' +
          '"Freguês! Ninguém vende mais barato tão longe da cidade", diz ele, sem ninguém perguntar.',
        choices: [
          {
            id: 'comprar-pocao',
            label: `Comprar uma poção de cura (${potion} PO)`,
            requires: [{ type: 'gold', amount: potion }],
            lockedLabel: `Comprar uma poção de cura (${potion} PO, falta ouro)`,
            success: {
              text: 'Ele embrulha o frasco num trapo como se fosse uma joia.',
              effects: [
                { type: 'addGold', amount: -potion },
                { type: 'addItem', itemId: 'pocao-de-cura' },
              ],
            },
          },
          {
            id: 'comprar-tonico',
            label: `Comprar um tônico arcano (${tonic} PO)`,
            requires: [{ type: 'gold', amount: tonic }],
            lockedLabel: `Comprar um tônico arcano (${tonic} PO, falta ouro)`,
            success: {
              text: '"Esse aí é forte. Não beba em jejum."',
              effects: [
                { type: 'addGold', amount: -tonic },
                { type: 'addItem', itemId: 'tonico-arcano' },
              ],
            },
          },
          {
            id: 'conversar',
            label: 'Perguntar o que ele sabe deste lugar',
            once: true,
            success: { text: `Ele baixa a voz. ${bossHint(ctx)}` },
          },
        ],
      };
    },
  },
  {
    id: 'emboscada',
    weight: 3,
    build: (ctx) => {
      const enemies = ctx.encounter(ctx.nd);
      const victory = ctx.pass('Os emboscados caem. O caminho está livre.');
      return {
        text: 'Restos de uma fogueira e cobertores amassados: era daqui que eles vigiavam.',
        choices: [],
        gate: {
          text:
            'O lugar está quieto demais. Há marcas de botas frescas no chão e nenhum som, ' +
            'nem de rato.',
          choices: [
            {
              id: 'avancar',
              label: 'Avançar com cuidado',
              check: { skill: 'percepcao', dc: ctx.dc() },
              success: {
                text: `Você nota os vultos escondidos a tempo: ${ctx.describe(enemies)}. Eles saltam para atacar.`,
                combat: { enemies, victory, fled: { next: ctx.parentSceneId } },
              },
              failure: {
                text: `Um golpe vem do escuro antes que você veja quem atacou: ${ctx.describe(enemies)}!`,
                effects: [{ type: 'damage', dice: ctx.hazard(), cause: 'uma emboscada' }],
                combat: { enemies, victory, fled: { next: ctx.parentSceneId } },
              },
            },
          ],
        },
      };
    },
  },
  {
    id: 'santuario',
    weight: 2,
    build: (ctx) => {
      const blessed = ctx.flag('bencao');
      const offering = 5 * ctx.nd;
      return {
        text:
          'Um nicho com a imagem gasta de uma divindade que você não reconhece. Há uma bacia ' +
          'de água limpa aos pés dela, o que não faz sentido nenhum num lugar destes.',
        choices: [
          {
            id: 'rezar',
            label: 'Rezar diante da imagem',
            requires: [{ type: 'not', condition: { type: 'flag', flag: blessed } }],
            success: {
              text: 'Uma calma estranha desce sobre você. As dores diminuem.',
              effects: [
                { type: 'setFlag', flag: blessed },
                { type: 'heal', dice: `${ctx.nd + 1}d6` },
                { type: 'restoreMp', dice: `${ctx.nd}d4` },
              ],
            },
          },
          {
            id: 'oferenda',
            label: `Deixar uma oferenda e rezar (${offering} PO)`,
            requires: [
              { type: 'not', condition: { type: 'flag', flag: blessed } },
              { type: 'gold', amount: offering },
            ],
            success: {
              text: 'A água da bacia brilha por um instante. Você se sente inteiro de novo.',
              effects: [
                { type: 'setFlag', flag: blessed },
                { type: 'addGold', amount: -offering },
                { type: 'heal', dice: 'full' },
                { type: 'restoreMp', dice: 'full' },
              ],
            },
          },
        ],
      };
    },
  },
  {
    id: 'ferido',
    weight: 2,
    build: (ctx) => {
      const helped = ctx.flag('ajudado');
      const notHelped = {
        type: 'not' as const,
        condition: { type: 'flag' as const, flag: helped },
      };
      return {
        variants: [
          {
            when: [{ type: 'flag', flag: helped }],
            text: 'O lugar onde o aventureiro ferido estava agora está vazio.',
          },
        ],
        text:
          'Encostado na parede, um aventureiro de armadura amassada aperta um ferimento na ' +
          'barriga. "Os outros me deixaram para trás", ele diz. "Me ajuda?"',
        choices: [
          {
            id: 'tratar',
            label: 'Tratar os ferimentos',
            requires: [notHelped],
            check: { skill: 'cura', dc: ctx.dc(-2) },
            success: {
              text:
                'Você limpa e enfaixa o corte. Ele respira melhor e aperta sua mão. ' +
                '"Leve isto. Não vou precisar mais aqui embaixo."',
              effects: [
                { type: 'setFlag', flag: helped },
                { type: 'addXp', amount: ctx.xp },
                { type: 'rollLoot', table: ctx.lootTable },
              ],
            },
            failure: {
              text:
                'Você faz o que pode, mas o sangue não para. Ele agradece mesmo assim e sai ' +
                'mancando rumo à saída.',
              effects: [{ type: 'setFlag', flag: helped }],
            },
          },
          {
            id: 'dar-pocao',
            label: 'Dar a ele uma poção de cura',
            requires: [notHelped, { type: 'hasItem', itemId: 'pocao-de-cura' }],
            success: {
              text:
                'Ele bebe tudo de um gole e a cor volta ao rosto. "Fico te devendo. Toma, é ' +
                'o que eu tenho."',
              effects: [
                { type: 'setFlag', flag: helped },
                { type: 'removeItem', itemId: 'pocao-de-cura' },
                { type: 'addXp', amount: ctx.xp },
                { type: 'addGold', amount: 10 * ctx.nd },
                { type: 'rollLoot', table: ctx.lootTable },
              ],
            },
          },
        ],
      };
    },
  },
  {
    id: 'fonte',
    weight: 2,
    build: (ctx) => {
      const drank = ctx.flag('bebeu');
      return {
        text:
          'Uma fonte de pedra brota da parede, com água que corre em fios prateados. ' +
          'Moedas antigas brilham no fundo da bacia.',
        choices: [
          {
            id: 'beber',
            label: 'Beber da fonte',
            requires: [{ type: 'not', condition: { type: 'flag', flag: drank } }],
            check: { skill: 'fortitude', dc: ctx.dc(-2) },
            success: {
              text: 'A água é gelada e tem gosto de metal. Uma força nova corre pelo corpo.',
              effects: [
                { type: 'setFlag', flag: drank },
                { type: 'heal', dice: `${ctx.nd + 1}d8` },
              ],
            },
            failure: {
              text: 'A água desce queimando. O estômago se revira.',
              effects: [
                { type: 'setFlag', flag: drank },
                { type: 'damage', dice: ctx.hazard(), cause: 'a água de uma fonte estranha' },
              ],
            },
          },
          {
            id: 'moedas',
            label: 'Pescar as moedas do fundo',
            once: true,
            success: {
              text: 'Você enfia o braço na água gelada e junta o que consegue.',
              effects: [{ type: 'addGold', amount: 2 * ctx.nd + 3 }],
            },
          },
        ],
      };
    },
  },
];
