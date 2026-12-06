import { describe, expect, it } from 'vitest';
import type { Scene } from './types';
import { validateScenes } from './validate';

const ok: Scene[] = [
  { id: 'a', text: 'A', choices: [{ id: 'b', label: 'B', success: { next: 'b' } }] },
  { id: 'b', text: 'B', onEnter: [{ type: 'endAdventure', result: 'victory' }], choices: [] },
];

describe('validateScenes', () => {
  it('aceita uma aventura correta', () => {
    expect(validateScenes(ok, 'a')).toEqual([]);
  });

  it('acusa cena inicial inexistente e destino inexistente', () => {
    expect(validateScenes(ok, 'x')).toContainEqual(expect.stringMatching(/inicial/));
    const bad: Scene[] = [
      { ...ok[0]!, choices: [{ id: 'z', label: 'Z', success: { next: 'nada' } }] },
      ok[1]!,
    ];
    expect(validateScenes(bad, 'a')).toContainEqual(expect.stringMatching(/"nada" não existe/));
  });

  it('acusa beco sem saída e falta de escolha sempre disponível', () => {
    const bad: Scene[] = [ok[0]!, { id: 'b', text: 'B', choices: [] }];
    const problems = validateScenes(bad, 'a');
    expect(problems).toContainEqual(expect.stringMatching(/beco sem saída/));
    expect(problems).toContainEqual(expect.stringMatching(/nenhuma cena final/));
  });

  it('acusa teste sem falha, flag nunca definida e dados inválidos', () => {
    const bad: Scene[] = [
      {
        id: 'a',
        text: 'A',
        choices: [
          { id: 'b', label: 'B', success: { next: 'b' } },
          {
            id: 't',
            label: 'T',
            requires: [{ type: 'not', condition: { type: 'flag', flag: 'fantasma' } }],
            check: { skill: 'luta', dc: 10 },
            success: { effects: [{ type: 'damage', dice: '2x6' }] },
          },
        ],
      },
      ok[1]!,
    ];
    const problems = validateScenes(bad, 'a');
    expect(problems).toContainEqual(expect.stringMatching(/sem resultado de falha/));
    expect(problems).toContainEqual(expect.stringMatching(/"fantasma" nunca é definida/));
    expect(problems).toContainEqual(expect.stringMatching(/dados inválidos/));
  });

  it('acusa cenas inalcançáveis e ids repetidos', () => {
    const bad: Scene[] = [...ok, { ...ok[0]!, id: 'ilha' }, ok[1]!];
    const problems = validateScenes(bad, 'a');
    expect(problems).toContainEqual(expect.stringMatching(/ilha: inalcançável/));
    expect(problems).toContainEqual(expect.stringMatching(/duplicada: b/));
  });
});
