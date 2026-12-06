import { describe, expect, it } from 'vitest';
import { Rng, createRngState } from '../../core/rng';
import { availableChoices, newGame, step } from '../../game/step';
import { testHero } from '../../game/testing';
import { validateScenes } from '../../scenes/validate';
import { ADVENTURES } from '.';

describe.each(ADVENTURES)('aventura $adventure.name', ({ adventure, scenes }) => {
  it('passa no validador de conteúdo', () => {
    expect(validateScenes(scenes, adventure.startSceneId)).toEqual([]);
  });

  it('cenas pertencem ao prefixo da aventura', () => {
    const prefix = adventure.startSceneId.split('.')[0];
    for (const s of scenes) expect(s.id.startsWith(`${prefix}.`)).toBe(true);
  });

  it('sobrevive a 300 partidas com escolhas aleatórias', () => {
    const endings = { finished: 0, dead: 0, playing: 0 };
    for (let seed = 0; seed < 300; seed++) {
      const policy = new Rng(createRngState(`politica-${seed}`));
      let { state } = newGame(testHero({ hp: 27 }), seed, adventure.id);
      for (let turn = 0; turn < 200 && state.status === 'playing'; turn++) {
        const options = availableChoices(state).filter((c) => !c.locked);
        expect(options.length, `sem escolhas em ${state.sceneId}`).toBeGreaterThan(0);
        state = step(state, { type: 'choose', choiceId: policy.pick(options).id }).state;
      }
      endings[state.status]++;
    }
    expect(endings.finished).toBeGreaterThan(0);
  });
});
