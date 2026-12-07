import { describe, expect, it } from 'vitest';
import { getClass } from '../content/classes';
import type { GameState } from '../game/state';
import { newGame, setIdleSettings, step } from '../game/step';
import { testHero } from '../game/testing';
import { startingGear } from '../items/inventory';
import { loadState } from '../save/migrate';
import { cityId } from '../world/city';
import { bestEquipUpgrade } from './gear';
import { IMPORTANT_TAG, idleDecision } from './policy';
import {
  OFFLINE_MAX_HOURS,
  describeIdleReport,
  formatDuration,
  idleReport,
  offlineActions,
  runIdle,
} from './run';
import { defaultIdleSettings, type IdleSettings } from './types';

const on = (patch: Partial<IdleSettings> = {}): IdleSettings => ({
  ...defaultIdleSettings(),
  active: true,
  autoLevelUp: true,
  travel: true,
  ...patch,
});

const world = (seed: number | string = 1, classId = 'guerreiro') =>
  newGame(testHero({ classId, ...startingGear(getClass(classId)!) }), seed, 'mundo').state;

describe('política do idle', () => {
  it('joga o ciclo cidade → masmorra → cidade sozinho e ganha XP e ouro', () => {
    const start = world('idle-1');
    const run = runIdle(start, on(), { maxActions: 1500, safe: true });
    expect(run.state.xp).toBeGreaterThan(0);
    expect(run.state.world!.expeditions).toBeGreaterThan(0);
    expect(run.state.status).toBe('playing');
  });

  it('é determinística: a mesma jornada e os mesmos ajustes dão o mesmo resultado', () => {
    const a = runIdle(world('det'), on(), { maxActions: 400, safe: false });
    const b = runIdle(world('det'), on(), { maxActions: 400, safe: false });
    expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state));
  });

  it('no modo seguro nunca morre, em nenhuma classe e estilo', () => {
    for (const classId of ['guerreiro', 'ladino', 'arcanista']) {
      for (const style of ['cautelosa', 'equilibrada', 'agressiva'] as const) {
        for (let seed = 0; seed < 8; seed++) {
          const run = runIdle(world(`seguro-${seed}`, classId), on({ style }), {
            maxActions: 600,
            safe: true,
          });
          expect(run.state.status, `${classId} ${style} ${seed}`).toBe('playing');
          if (run.stop?.reason === 'perigo') expect(run.state.combat).toBeNull();
        }
      }
    }
  }, 30_000);

  it('nunca fica preso repetindo a mesma escolha', () => {
    for (const classId of ['guerreiro', 'ladino']) {
      for (let seed = 0; seed < 6; seed++) {
        const run = runIdle(world(`preso-${seed}`, classId), on(), {
          maxActions: 3000,
          safe: true,
        });
        expect(run.stop?.reason, `${classId} ${seed} em ${run.state.sceneId}`).not.toBe('travado');
      }
    }
  }, 30_000);

  it('fora do modo seguro o herói pode morrer (o idle não trapaceia na tela)', () => {
    let deaths = 0;
    for (let seed = 0; seed < 20; seed++) {
      const run = runIdle(world(`morte-${seed}`, 'arcanista'), on({ style: 'agressiva' }), {
        maxActions: 600,
        safe: false,
      });
      if (run.state.status === 'dead') deaths++;
    }
    expect(deaths).toBeGreaterThan(0);
  });

  it('pausa na subida de nível se não escolhe sozinho', () => {
    let state = world('nivel');
    state = { ...state, xp: 49 };
    const run = runIdle(state, on({ autoLevelUp: false }), { maxActions: 3000, safe: true });
    if (run.state.pendingChoices.length > 0) {
      expect(run.stop?.reason).toBe('nivel');
      const auto = idleDecision(run.state, on({ autoLevelUp: true }));
      expect(auto.kind).toBe('act');
    } else {
      expect(run.stop?.reason).toBe('perigo');
    }
  });

  it('pausa quando o herói já pode ir para a próxima região e a viagem não é automática', () => {
    const state: GameState = {
      ...world('regiao'),
      character: { ...world('regiao').character, level: 5 },
    };
    const run = runIdle(state, on({ travel: false }), { maxActions: 50, safe: true });
    expect(run.stop?.reason).toBe('regiao');
    const travelling = runIdle(state, on({ travel: true }), { maxActions: 50, safe: true });
    expect(travelling.state.world!.regionId === 'mata' || !!travelling.state.world!.road).toBe(
      true,
    );
  });

  it('pausa em cena marcada como importante e em aventura escrita à mão', () => {
    const cripta = newGame(testHero(), 1, 'cripta-do-moinho').state;
    expect(idleDecision(cripta, on())).toMatchObject({ kind: 'pause', reason: 'importante' });

    let dungeon = newGame(testHero(), 2, 'masmorra').state;
    expect(idleDecision(dungeon, on()).kind).toBe('act');
    dungeon = JSON.parse(JSON.stringify(dungeon)) as GameState;
    dungeon.dungeon!.scenes[dungeon.sceneId]!.tags = [IMPORTANT_TAG];
    expect(idleDecision(dungeon, on())).toMatchObject({ kind: 'pause', reason: 'importante' });
  });

  it('na masmorra avulsa, nunca escolhe sair (isso encerraria a jornada)', () => {
    for (let seed = 0; seed < 15; seed++) {
      const start = newGame(testHero(), `avulsa-${seed}`, 'masmorra').state;
      const run = runIdle(start, on(), { maxActions: 1500, safe: true });
      expect(run.state.status).toBe('playing');
      expect(run.stop?.reason).toMatch(/saida|perigo/);
    }
  });

  it('equipa sozinho uma versão encantada da arma que usa', () => {
    const hero = testHero({
      inventory: [...testHero().inventory, { itemId: 'espada-longa-1', qty: 1 }],
    });
    expect(bestEquipUpgrade(hero)).toBe('espada-longa-1');
    const other = testHero({
      inventory: [...testHero().inventory, { itemId: 'maca-2', qty: 1 }],
    });
    expect(bestEquipUpgrade(other)).toBeNull();
  });

  it('cura no templo quando está ferido e tem ouro', () => {
    const base = world('templo');
    const state: GameState = {
      ...base,
      gold: 100,
      character: { ...base.character, hp: 5 },
    };
    const decision = idleDecision(state, on());
    expect(decision).toMatchObject({ kind: 'act', action: { type: 'choose', choiceId: 'templo' } });
    const atTemple = step(state, { type: 'choose', choiceId: 'templo' }).state;
    expect(atTemple.sceneId).toBe(cityId('vale', 'templo'));
    expect(idleDecision(atTemple, on())).toMatchObject({
      kind: 'act',
      action: { type: 'choose', choiceId: 'cura' },
    });
  });
});

describe('progresso offline', () => {
  it('limita as ações pelo teto de horas', () => {
    expect(offlineActions(-5)).toBe(0);
    expect(offlineActions(60_000)).toBe(4);
    expect(offlineActions(100 * 3600_000)).toBe(offlineActions(OFFLINE_MAX_HOURS * 3600_000));
  });

  it('resume o que aconteceu', () => {
    const start = world('resumo');
    const run = runIdle(start, on(), { maxActions: 800, safe: true });
    const report = idleReport(start, run);
    expect(report.actions).toBe(run.actions);
    expect(report.xp).toBe(run.state.xp - start.xp);
    const lines = describeIdleReport(report);
    expect(lines[0]).toMatch(/ações: \+\d+ XP/);
    expect(formatDuration(30_000)).toBe('menos de 1 min');
    expect(formatDuration(125 * 60_000)).toBe('2 h 05 min');
  });

  it('os ajustes ficam no save e não gastam turno', () => {
    const state = world('ajustes');
    const changed = setIdleSettings(state, { active: true, style: 'cautelosa' });
    expect(changed.turn).toBe(state.turn);
    expect(changed.rng).toEqual(state.rng);
    const loaded = loadState(JSON.parse(JSON.stringify(changed)));
    expect(loaded.idle).toMatchObject({ active: true, style: 'cautelosa' });
  });

  it('migra saves da versão 5 com o idle desligado', () => {
    const state = world('v5') as unknown as Record<string, unknown>;
    const old: Record<string, unknown> = { ...state, version: 5 };
    delete old.idle;
    const loaded = loadState(old);
    expect(loaded.idle).toEqual(defaultIdleSettings());
  });
});
