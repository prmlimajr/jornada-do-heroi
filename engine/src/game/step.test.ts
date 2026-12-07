import { describe, expect, it } from 'vitest';
import type { Scene } from '../scenes/types';
import { describeEvent } from './events';
import { InvalidActionError, availableChoices, newGame, step } from './step';
import { testHero } from './testing';

// Cenas de teste. CD -100 sempre passa; CD 100 sempre falha.
const scenes: Scene[] = [
  {
    id: 'a',
    text: [{ when: [{ type: 'revisit' }], text: 'De volta a A.' }, { text: 'Cena A.' }],
    choices: [
      { id: 'ir-b', label: 'Ir para B', success: { next: 'b' } },
      {
        id: 'facil',
        label: 'Teste fácil',
        check: { skill: 'atletismo', dc: -100 },
        success: { text: 'Passou.', effects: [{ type: 'setFlag', flag: 'passou' }] },
        failure: { text: 'Falhou.' },
      },
      {
        id: 'dificil',
        label: 'Teste difícil',
        check: { skill: 'atletismo', dc: 100 },
        success: { text: 'Impossível.' },
        failure: { text: 'Falhou.', effects: [{ type: 'damage', dice: '5' }] },
      },
      {
        id: 'segredo',
        label: 'Porta secreta',
        requires: [{ type: 'flag', flag: 'passou' }],
        success: { next: 'b' },
      },
      {
        id: 'arcano',
        label: 'Magia',
        requires: [{ type: 'class', classId: 'arcanista' }],
        lockedLabel: 'Magia (só arcanistas)',
        success: { next: 'b' },
      },
      {
        id: 'moeda',
        label: 'Pegar moeda',
        once: true,
        success: {
          effects: [
            { type: 'addGold', amount: 3 },
            { type: 'addXp', amount: 7 },
          ],
        },
      },
      {
        id: 'abismo',
        label: 'Pular no abismo',
        success: {
          effects: [
            { type: 'damage', dice: '100' },
            { type: 'addXp', amount: 1 },
          ],
        },
      },
    ],
  },
  {
    id: 'b',
    text: 'Cena B.',
    choices: [
      { id: 'voltar', label: 'Voltar', success: { next: 'a' } },
      { id: 'fim', label: 'Terminar', success: { next: 'fim' } },
    ],
  },
  {
    id: 'fim',
    text: 'Fim.',
    onEnter: [
      { type: 'heal', dice: 'full' },
      { type: 'endAdventure', result: 'victory' },
    ],
    choices: [],
  },
];
const lookup = (id: string) => scenes.find((s) => s.id === id);
const start = () => newGame(testHero(), 1, 'teste', lookup, 'a');
const ids = (state: ReturnType<typeof start>['state']) =>
  availableChoices(state, lookup).map((c) => c.id);

describe('newGame', () => {
  it('entra na cena inicial e narra o texto', () => {
    const { state, events } = start();
    expect(state.sceneId).toBe('a');
    expect(state.status).toBe('playing');
    expect(state.sceneVisits).toEqual({ a: 1 });
    expect(events).toEqual([{ type: 'narration', text: 'Cena A.' }]);
  });

  it('não compartilha referência com o personagem recebido', () => {
    const hero = testHero();
    const { state } = newGame(hero, 1, 'teste', lookup, 'a');
    state.character.hp = 1;
    expect(hero.hp).toBe(27);
  });

  it('usa a aventura padrão quando nenhuma cena é dada', () => {
    expect(newGame(testHero(), 1).state.sceneId).toBe('cripta.moinho');
    expect(() => newGame(testHero(), 1, 'nao-existe')).toThrow(/Aventura/);
  });
});

describe('availableChoices', () => {
  it('esconde escolhas com requisito não cumprido e mostra as que têm lockedLabel', () => {
    const { state } = start();
    expect(ids(state)).not.toContain('segredo');
    const arcano = availableChoices(state, lookup).find((c) => c.id === 'arcano');
    expect(arcano).toMatchObject({ locked: true, label: 'Magia (só arcanistas)' });
  });

  it('informa teste, CD e bônus', () => {
    const { state } = start();
    const facil = availableChoices(state, lookup).find((c) => c.id === 'facil');
    expect(facil?.check).toEqual({ skill: 'atletismo', dc: -100, bonus: 5 });
  });
});

describe('step', () => {
  it('não altera o estado recebido', () => {
    const { state } = start();
    const snapshot = JSON.stringify(state);
    step(state, { type: 'choose', choiceId: 'ir-b' }, lookup);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('muda de cena e conta visitas, usando a variação de texto', () => {
    let { state } = start();
    ({ state } = step(state, { type: 'choose', choiceId: 'ir-b' }, lookup));
    expect(state.sceneId).toBe('b');
    const r = step(state, { type: 'choose', choiceId: 'voltar' }, lookup);
    expect(r.state.sceneVisits.a).toBe(2);
    expect(r.events).toContainEqual({ type: 'narration', text: 'De volta a A.' });
    expect(r.state.turn).toBe(2);
  });

  it('resolve teste com sucesso, aplicando efeitos e liberando escolhas', () => {
    const { state } = start();
    const r = step(state, { type: 'choose', choiceId: 'facil' }, lookup);
    expect(r.events[0]).toMatchObject({ type: 'check', skill: 'atletismo', success: true });
    expect(r.state.flags.passou).toBe(1);
    expect(ids(r.state)).toContain('segredo');
  });

  it('resolve teste com falha usando o resultado de falha', () => {
    const { state } = start();
    const r = step(state, { type: 'choose', choiceId: 'dificil' }, lookup);
    expect(r.events[0]).toMatchObject({ type: 'check', success: false });
    expect(r.state.character.hp).toBe(22);
    expect(r.events).toContainEqual({ type: 'damage', amount: 5, hp: 22, maxHp: 27 });
  });

  it('escolhas "once" somem depois de usadas', () => {
    const { state } = start();
    const r = step(state, { type: 'choose', choiceId: 'moeda' }, lookup);
    expect(r.state.gold).toBe(3);
    expect(r.state.xp).toBe(7);
    expect(ids(r.state)).not.toContain('moeda');
    expect(() => step(r.state, { type: 'choose', choiceId: 'moeda' }, lookup)).toThrow(
      InvalidActionError,
    );
  });

  it('rejeita escolhas inexistentes ou bloqueadas', () => {
    const { state } = start();
    expect(() => step(state, { type: 'choose', choiceId: 'xyz' }, lookup)).toThrow(
      InvalidActionError,
    );
    expect(() => step(state, { type: 'choose', choiceId: 'segredo' }, lookup)).toThrow(
      InvalidActionError,
    );
    expect(() => step(state, { type: 'choose', choiceId: 'arcano' }, lookup)).toThrow(
      InvalidActionError,
    );
  });

  it('PV a zero mata o herói e interrompe os efeitos seguintes', () => {
    const { state } = start();
    const r = step(
      { ...state, difficulty: 'dificil' },
      { type: 'choose', choiceId: 'abismo' },
      lookup,
    );
    expect(r.state.status).toBe('dead');
    expect(r.state.character.hp).toBe(0);
    expect(r.state.xp).toBe(0);
    expect(r.events.at(-1)).toEqual({
      type: 'death',
      name: 'Teste',
      cause: 'os perigos da aventura',
    });
    expect(r.state.stats.deathCause).toBe('os perigos da aventura');
    expect(availableChoices(r.state, lookup)).toEqual([]);
    expect(() => step(r.state, { type: 'choose', choiceId: 'ir-b' }, lookup)).toThrow(
      InvalidActionError,
    );
  });

  it('a cena final cura, encerra a aventura e não aceita mais ações', () => {
    let { state } = start();
    ({ state } = step(state, { type: 'choose', choiceId: 'dificil' }, lookup));
    ({ state } = step(state, { type: 'choose', choiceId: 'ir-b' }, lookup));
    const r = step(state, { type: 'choose', choiceId: 'fim' }, lookup);
    expect(r.state.status).toBe('finished');
    expect(r.state.result).toBe('victory');
    expect(r.state.character.hp).toBe(27);
    expect(r.events).toContainEqual({ type: 'heal', amount: 5, hp: 27, maxHp: 27 });
  });

  it('é determinístico: mesma seed e mesmas ações dão o mesmo resultado', () => {
    const play = () => {
      let { state } = newGame(testHero(), 'seed', 'teste', lookup, 'a');
      const log = [];
      for (const choiceId of ['facil', 'dificil', 'facil']) {
        const r = step(state, { type: 'choose', choiceId }, lookup);
        state = r.state;
        log.push(...r.events);
      }
      return { state, log };
    };
    expect(play()).toEqual(play());
  });
});

describe('describeEvent', () => {
  it('formata testes no padrão do log', () => {
    expect(
      describeEvent({
        type: 'check',
        skill: 'atletismo',
        natural: 12,
        bonus: 4,
        total: 16,
        dc: 15,
        success: true,
      }),
    ).toBe('Atletismo: 12 + 4 = 16 contra CD 15, sucesso.');
    expect(
      describeEvent({
        type: 'check',
        skill: 'misticismo',
        natural: 9,
        bonus: -1,
        total: 8,
        dc: 12,
        success: false,
      }),
    ).toBe('Misticismo: 9 − 1 = 8 contra CD 12, falha.');
  });

  it('formata dano, ouro e morte', () => {
    expect(describeEvent({ type: 'damage', amount: 3, hp: 20, maxHp: 23 })).toBe(
      'Você sofre 3 de dano. PV 20/23.',
    );
    expect(describeEvent({ type: 'gold', amount: 5, total: 12 })).toMatch(/\+5 peças de ouro/);
    expect(describeEvent({ type: 'death', name: 'Ana', cause: 'x' })).toMatch(/^Ana cai/);
  });
});
