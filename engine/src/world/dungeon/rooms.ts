import { CHESTS, PUZZLES, SEARCH_TEXTS, TRAPS } from '../../content/dungeons/comum';
import type { Choice, Condition, Outcome } from '../../scenes/types';
import type { RoomContent, RoomContext } from './context';
import type { RoomKind } from './types';

/**
 * Modelos de sala. Cada um devolve o conteúdo próprio da sala (texto extra, escolhas e,
 * se houver, a cena que a guarda). Saídas, "Voltar" e a descrição do lugar vêm do gerador.
 */

const notFlag = (flag: string): Condition => ({ type: 'not', condition: { type: 'flag', flag } });

function search(ctx: RoomContext): Choice {
  const gold = ctx.rng.next() < 0.5;
  return {
    id: 'vasculhar',
    label: 'Vasculhar o lugar',
    once: true,
    check: { skill: 'percepcao', dc: ctx.dc(-1) },
    success: {
      text: ctx.rng.pick(SEARCH_TEXTS),
      effects: gold
        ? [{ type: 'addGold', amount: 3 * ctx.nd + ctx.rng.int(1, 6) }]
        : [{ type: 'rollLoot', table: ctx.lootTable }],
    },
    failure: { text: 'Você revira tudo e só encontra pó e teias.' },
  };
}

/** Acampar numa sala vazia: recupera PV e PM, mas um teste ruim atrai visitantes. */
function camp(ctx: RoomContext): Choice {
  const enemies = ctx.encounter(ctx.combatBudget * 0.5);
  const rest = [
    { type: 'heal' as const, dice: `${ctx.nd + 1}d6` },
    { type: 'restoreMp' as const, dice: `${ctx.nd}d4` },
  ];
  return {
    id: 'acampar',
    label: 'Acampar aqui por algumas horas',
    once: true,
    check: { skill: 'sobrevivencia', dc: ctx.dc(-2) },
    success: {
      text: 'Você escolhe um canto protegido e dorme em turnos curtos. Ninguém aparece.',
      effects: rest,
    },
    failure: {
      text: `Você acorda com passos perto demais: ${ctx.describe(enemies)}!`,
      combat: {
        enemies,
        victory: {
          text: 'Com os visitantes fora do caminho, você ainda consegue descansar um pouco.',
          effects: [{ type: 'heal', dice: `${ctx.nd}d4` }],
        },
      },
    },
  };
}

function corridor(ctx: RoomContext): RoomContent {
  return { choices: [search(ctx), camp(ctx)] };
}

function combat(ctx: RoomContext): RoomContent {
  const factor = ctx.rng.pick([0.5, 0.75, 1]);
  const enemies = ctx.encounter(ctx.combatBudget * factor);
  const who = ctx.describe(enemies);
  const fought = ctx.flag('vencida');
  const victoryInRoom = ctx.pass('O último inimigo cai. A sala é sua.', [
    { type: 'setFlag', flag: fought },
  ]);
  const alert = ctx.flag('alerta');
  const fight: Outcome = {
    effects: [{ type: 'setFlag', flag: alert }],
    combat: { enemies, victory: victoryInRoom, fled: { next: ctx.parentSceneId } },
  };
  return {
    variants: [
      {
        when: [notFlag(fought)],
        text: 'Os inimigos continuam aqui, sem saber de você.',
      },
    ],
    choices: [
      {
        id: 'emboscar',
        label: 'Atacar de surpresa',
        requires: [notFlag(fought)],
        success: {
          text: 'Você sai das sombras com a arma em punho.',
          combat: {
            enemies,
            victory: {
              text: 'O último inimigo cai. A sala é sua.',
              effects: [{ type: 'setFlag', flag: fought }],
            },
          },
        },
      },
      search(ctx),
    ],
    gate: {
      text: [
        {
          when: [{ type: 'flag', flag: alert }],
          text: `Os inimigos continuam aqui, agora atentos: ${who}.`,
        },
        {
          text: `${ctx.rng.pick(ctx.theme.encounterIntros)} Você vê ${who}. Ainda não notaram você.`,
        },
      ],
      choices: [
        { id: 'lutar', label: 'Lutar', success: fight },
        {
          id: 'esgueirar',
          label: 'Passar escondido',
          requires: [notFlag(alert)],
          once: true,
          check: { skill: 'furtividade', dc: ctx.dc() },
          success: ctx.pass('Você passa colado à parede, no escuro, sem ninguém virar a cabeça.'),
          failure: { text: 'Uma pedra rola sob o seu pé. Todos se viram para você!', ...fight },
        },
      ],
    },
  };
}

function trap(ctx: RoomContext): RoomContent {
  const t = ctx.rng.pick(TRAPS);
  const hit = { type: 'damage' as const, dice: ctx.hazard(), cause: t.cause };
  return {
    choices: [search(ctx)],
    gate: {
      text: t.text,
      choices: [
        {
          id: 'desarmar',
          label: 'Desarmar a armadilha',
          once: true,
          check: { skill: 'ladinagem', dc: ctx.dc() },
          success: ctx.pass(t.disarmed, [{ type: 'addXp', amount: ctx.xp }]),
          failure: ctx.pass(t.triggered, [hit]),
        },
        {
          id: 'atravessar',
          label: t.cross.label,
          check: { skill: t.cross.skill, dc: ctx.dc() },
          success: ctx.pass(t.crossed),
          failure: ctx.pass(t.triggered, [hit]),
        },
      ],
    },
  };
}

function chest(ctx: RoomContext, times: number): { text: string; choices: Choice[] } {
  const c = ctx.rng.pick(CHESTS);
  const opened = ctx.flag('aberto');
  const loot = (n: number) => [
    { type: 'setFlag' as const, flag: opened },
    { type: 'rollLoot' as const, table: ctx.lootTable, times: n },
  ];
  if (!c.locked) {
    return {
      text: c.text,
      choices: [
        {
          id: 'abrir',
          label: 'Ver o que tem dentro',
          requires: [notFlag(opened)],
          success: { text: 'Você revira o conteúdo com cuidado.', effects: loot(times) },
        },
      ],
    };
  }
  const choices: Choice[] = [
    {
      id: 'destrancar',
      label: 'Abrir a fechadura',
      requires: [notFlag(opened)],
      once: true,
      check: { skill: 'ladinagem', dc: ctx.dc() },
      success: { text: 'A fechadura cede com um clique satisfeito.', effects: loot(times) },
      failure: { text: 'A gazua entorta dentro da fechadura. Não vai dar assim.' },
    },
    {
      id: 'arrombar',
      label: 'Arrombar na força',
      requires: [notFlag(opened)],
      once: true,
      check: { skill: 'atletismo', dc: ctx.dc(2) },
      success: {
        text: 'A tampa arrebenta. Algo se quebrou lá dentro, mas sobrou bastante coisa.',
        effects: loot(Math.max(1, times - 1)),
      },
      failure: { text: 'Você chuta, empurra e xinga. A tampa não cede.' },
    },
  ];
  return { text: c.text, choices };
}

function treasure(ctx: RoomContext): RoomContent {
  return chest(ctx, 2);
}

function puzzle(ctx: RoomContext): RoomContent {
  const p = ctx.rng.pick(PUZZLES);
  const taken = ctx.flag('pego');
  return {
    text: 'O que a passagem guardava está aqui: prateleiras com oferendas antigas.',
    choices: [
      {
        id: 'pegar',
        label: 'Recolher as oferendas',
        requires: [notFlag(taken)],
        success: {
          effects: [
            { type: 'setFlag', flag: taken },
            { type: 'rollLoot', table: ctx.lootTable, times: 2 },
          ],
        },
      },
    ],
    gate: {
      text: p.text,
      choices: [
        {
          id: 'resolver',
          label: p.solve.label,
          once: true,
          check: { skill: p.solve.skill, dc: ctx.dc() },
          success: ctx.pass(p.solved, [{ type: 'addXp', amount: ctx.xp }]),
          failure: { text: p.failed },
        },
        {
          id: 'forcar',
          label: 'Forçar a passagem',
          check: { skill: 'atletismo', dc: ctx.dc(3) },
          success: ctx.pass(p.forced),
          failure: {
            text: 'Nada se mexe, e você machuca o ombro tentando.',
            effects: [{ type: 'damage', dice: '1d4', cause: 'teimosia diante de uma porta' }],
          },
        },
      ],
    },
  };
}

function boss(ctx: RoomContext): RoomContent {
  const enemies = ctx.encounter(ctx.bossBudget, { boss: true });
  return {
    ...chest(ctx, 3),
    gate: {
      text:
        `${ctx.rng.pick(ctx.theme.encounterIntros)} Este é o coração do lugar, e quem manda ` +
        `aqui está à sua espera: ${ctx.describe(enemies)}.`,
      choices: [
        {
          id: 'enfrentar',
          label: 'Enfrentar o chefe',
          success: {
            combat: {
              enemies,
              boss: true,
              victory: ctx.pass('O chefe tomba, e com ele o silêncio volta ao lugar.'),
              fled: { next: ctx.parentSceneId },
            },
          },
        },
      ],
    },
  };
}

/** Modelos por tipo de sala. Entrada e evento são montados no gerador. */
export const ROOM_BUILDERS: Partial<Record<RoomKind, (ctx: RoomContext) => RoomContent>> = {
  corredor: corridor,
  combate: combat,
  armadilha: trap,
  tesouro: treasure,
  enigma: puzzle,
  chefe: boss,
};
