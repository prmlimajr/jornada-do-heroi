import type { RoadEvent } from '../../world/travel';

/**
 * Eventos de viagem entre regiões. `build` devolve as cenas do evento (a primeira é a de
 * entrada; todas terminam indo para `ctx.arrival`) ou só um texto, para viagens tranquilas.
 * Evento novo: acrescente aqui com um peso; o teste de viagens valida as cenas geradas.
 */
export const ROAD_EVENTS: readonly RoadEvent[] = [
  {
    id: 'tranquila',
    weight: 4,
    build: (ctx) =>
      ctx.rng.pick([
        'A viagem é longa e sem surpresas. Bolhas nos pés, céu limpo e a cidade no horizonte.',
        'Você divide a estrada com uma caravana de mercadores e chega sem nenhum arranhão.',
        'Chove o caminho inteiro. Encharcado, mas inteiro, você avista as primeiras casas.',
      ]),
  },
  {
    id: 'emboscada',
    weight: 3,
    build: (ctx) => {
      const enemies = ctx.encounter(ctx.combatBudget * ctx.rng.pick([0.75, 1]));
      const start = ctx.scene('emboscada');
      return [
        {
          id: start,
          tags: ['estrada', 'evento'],
          text: `Numa curva da estrada, ${ctx.describe(enemies)} saem do mato e fecham a passagem.`,
          choices: [
            {
              id: 'lutar',
              label: 'Sacar a arma e lutar',
              success: {
                combat: {
                  enemies,
                  victory: { text: 'A estrada está livre de novo.', next: ctx.arrival },
                  fled: {
                    text: 'Você corre até perder o fôlego e só para perto da cidade.',
                    next: ctx.arrival,
                  },
                },
              },
            },
            {
              id: 'correr',
              label: 'Sair da estrada e correr pelo mato',
              check: { skill: 'atletismo', dc: ctx.dc() },
              success: {
                text: 'Você some entre as árvores e só volta à estrada bem mais adiante.',
                next: ctx.arrival,
              },
              failure: {
                text: 'Você tropeça numa raiz. Eles alcançam você.',
                combat: {
                  enemies,
                  victory: { text: 'A estrada está livre de novo.', next: ctx.arrival },
                  fled: { text: 'Desta vez você consegue escapar.', next: ctx.arrival },
                },
              },
            },
          ],
        },
      ];
    },
  },
  {
    id: 'mascate',
    weight: 2,
    build: (ctx) => {
      const price = 15;
      return [
        {
          id: ctx.scene('mascate'),
          tags: ['estrada', 'evento'],
          text: 'Um mascate com uma mula carregada acena da beira da estrada. "Poções, amigo? Preço de estrada, mais barato que na cidade!"',
          choices: [
            {
              id: 'comprar',
              label: `Comprar uma poção de cura (${price} PO)`,
              requires: [{ type: 'gold', amount: price }],
              lockedLabel: `Comprar uma poção de cura (${price} PO, falta ouro)`,
              success: { effects: [{ type: 'buy', itemId: 'pocao-de-cura', price }] },
            },
            {
              id: 'seguir',
              label: 'Agradecer e seguir viagem',
              success: { text: 'O mascate dá de ombros e volta a assobiar.', next: ctx.arrival },
            },
          ],
        },
      ];
    },
  },
  {
    id: 'ponte',
    weight: 2,
    build: (ctx) => [
      {
        id: ctx.scene('ponte'),
        tags: ['estrada', 'evento'],
        text: 'A ponte sobre o rio caiu. Sobrou uma tábua estreita, que balança, e uma correnteza que não perdoa.',
        choices: [
          {
            id: 'atravessar',
            label: 'Atravessar pela tábua',
            check: { skill: 'acrobacia', dc: ctx.dc(-2) },
            success: { text: 'Um passo, outro, e você está do outro lado.', next: ctx.arrival },
            failure: {
              text: 'A tábua vira e o rio leva você rio abaixo até uma margem de pedras.',
              effects: [{ type: 'damage', dice: ctx.hazard(), cause: 'a correnteza de um rio' }],
              next: ctx.arrival,
            },
          },
          {
            id: 'contornar',
            label: 'Dar a volta pelo vau, mais longe',
            success: {
              text: 'Meio dia a mais de caminhada e os pés molhados, mas você chega.',
              next: ctx.arrival,
            },
          },
        ],
      },
    ],
  },
  {
    id: 'peregrino',
    weight: 2,
    build: (ctx) => [
      {
        id: ctx.scene('peregrino'),
        tags: ['estrada', 'evento'],
        text: 'Um peregrino está caído à beira da estrada, com a perna ferida e o cantil vazio.',
        choices: [
          {
            id: 'ajudar',
            label: 'Cuidar da ferida dele',
            check: { skill: 'cura', dc: ctx.dc(-4) },
            success: {
              text: 'Você limpa e enfaixa a perna. Ele agradece com uma bênção e um mapa de atalhos.',
              effects: [{ type: 'addXp', amount: ctx.xp }],
              next: ctx.arrival,
            },
            failure: {
              text: 'Você faz o que pode, mas não é muito. Ajuda ele a chegar até a cidade, ao menos.',
              next: ctx.arrival,
            },
          },
          {
            id: 'seguir',
            label: 'Deixar um pouco de água e seguir',
            success: { text: 'Ele acena com a mão fraca.', next: ctx.arrival },
          },
        ],
      },
    ],
  },
  {
    id: 'carroca',
    weight: 1,
    build: (ctx) => [
      {
        id: ctx.scene('carroca'),
        tags: ['estrada', 'evento'],
        text: 'Uma carroça tombada, sem cavalos e sem dono. As caixas estão abertas, mas nem tudo foi levado.',
        choices: [
          {
            id: 'revirar',
            label: 'Revirar a carga',
            success: {
              text: 'No meio de palha e louça quebrada, você acha algo de valor.',
              effects: [{ type: 'rollLoot', table: ctx.lootTable }],
              next: ctx.arrival,
            },
          },
          {
            id: 'seguir',
            label: 'Não mexer no que não é seu',
            success: { text: 'Você segue em frente.', next: ctx.arrival },
          },
        ],
      },
    ],
  },
];
