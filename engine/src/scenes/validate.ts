import { parseDice } from '../core/dice';
import { getItem } from '../content/items';
import { getMonster } from '../content/monsters';
import { getLootTable } from '../content/tables/loot';
import { getTheme } from '../content/dungeons';
import { getRegion } from '../content/world/regions';
import { endsAdventure } from './effects';
import type { Condition, Effect, Outcome, Scene } from './types';

/** Todos os `next` de um resultado, incluindo os de vitória/fuga de combates aninhados. */
function outcomeTargets(outcome: Outcome | undefined): string[] {
  if (!outcome) return [];
  const targets = outcome.next ? [outcome.next] : [];
  if (outcome.combat) {
    targets.push(...outcomeTargets(outcome.combat.victory), ...outcomeTargets(outcome.combat.fled));
  }
  return targets;
}

export interface ValidateOptions {
  /** Cenas de fora do conjunto que podem ser destino de `next` (ex.: a cidade, no mundo). */
  external?: (sceneId: string) => boolean;
  /** Exige alguma cena final (endAdventure). Padrão: true. */
  requireEnding?: boolean;
}

/**
 * Validador de conteúdo. Devolve a lista de problemas (vazia = ok).
 * Roda nos testes para cada aventura, masmorra gerada, evento de estrada e cidade.
 */
export function validateScenes(
  scenes: readonly Scene[],
  startSceneId: string,
  options: ValidateOptions = {},
): string[] {
  const external = options.external ?? (() => false);
  const problems: string[] = [];
  const byId = new Map<string, Scene>();
  for (const scene of scenes) {
    if (byId.has(scene.id)) problems.push(`Cena duplicada: ${scene.id}`);
    byId.set(scene.id, scene);
  }
  if (!byId.has(startSceneId)) problems.push(`Cena inicial não existe: ${startSceneId}`);

  const flagsSet = new Set<string>();
  const flagsRead: { flag: string; where: string }[] = [];

  const checkItem = (itemId: string, where: string) => {
    if (!getItem(itemId)) problems.push(`${where}: item "${itemId}" não existe`);
  };

  const scenesRead: { sceneId: string; where: string }[] = [];

  const visitConditions = (conditions: readonly Condition[] | undefined, where: string) => {
    for (const c of conditions ?? []) {
      if (c.type === 'visited') scenesRead.push({ sceneId: c.sceneId, where });
      if (c.type === 'flag') flagsRead.push({ flag: c.flag, where });
      if (c.type === 'not') visitConditions([c.condition], where);
      if (c.type === 'any') visitConditions(c.conditions, where);
      if (c.type === 'hasItem') checkItem(c.itemId, where);
    }
  };

  const visitEffects = (effects: readonly Effect[] | undefined, where: string): void => {
    for (const e of effects ?? []) {
      if (e.type === 'if') {
        visitConditions(e.when, where);
        visitEffects(e.then, where);
        visitEffects(e.else, where);
      }
      if (e.type === 'setFlag') flagsSet.add(e.flag);
      if (e.type === 'addItem' || e.type === 'removeItem') checkItem(e.itemId, where);
      if (e.type === 'buy' || e.type === 'sell') {
        checkItem(e.itemId, where);
        if (e.price < 0) problems.push(`${where}: preço negativo`);
      }
      if (e.type === 'arrive' && !getRegion(e.regionId)) {
        problems.push(`${where}: região "${e.regionId}" não existe`);
      }
      if (e.type === 'rollLoot' && !getLootTable(e.table)) {
        problems.push(`${where}: tabela de loot "${e.table}" não existe`);
      }
      const dice =
        e.type === 'damage' || e.type === 'heal' || e.type === 'restoreMp' ? e.dice : null;
      if (dice !== null && dice !== 'full') {
        try {
          parseDice(dice);
        } catch {
          problems.push(`${where}: dados inválidos "${dice}"`);
        }
      }
    }
  };

  const checkNext = (next: string | undefined, where: string) => {
    if (next !== undefined && !byId.has(next) && !external(next)) {
      problems.push(`${where}: cena "${next}" não existe`);
    }
  };

  const visitOutcome = (outcome: Outcome | undefined, where: string): void => {
    if (!outcome) return;
    visitEffects(outcome.effects, where);
    checkNext(outcome.next, where);
    if (outcome.dungeon) {
      if (outcome.next) problems.push(`${where}: "next" é ignorado quando há "dungeon"`);
      if (outcome.combat) problems.push(`${where}: "dungeon" junto com combate`);
      const theme = outcome.dungeon.theme;
      if (theme !== undefined && !getTheme(theme)) {
        problems.push(`${where}: tema de masmorra "${theme}" não existe`);
      }
    }
    if (outcome.travel !== undefined) {
      if (!getRegion(outcome.travel))
        problems.push(`${where}: região "${outcome.travel}" não existe`);
      if (outcome.next || outcome.combat || outcome.dungeon) {
        problems.push(`${where}: "travel" junto com "next", combate ou masmorra`);
      }
    }
    const combat = outcome.combat;
    if (!combat) return;
    if (outcome.next) problems.push(`${where}: "next" é ignorado quando há combate`);
    if (combat.enemies.length === 0) problems.push(`${where}: combate sem inimigos`);
    const instanceIds: string[] = [];
    for (const enemy of combat.enemies) {
      const monster = getMonster(enemy.monster);
      if (!monster) problems.push(`${where}: monstro "${enemy.monster}" não existe`);
      const count = enemy.count ?? 1;
      if (count < 1) problems.push(`${where}: quantidade inválida de "${enemy.monster}"`);
      for (let i = 1; i <= count; i++) {
        const base = enemy.id ?? enemy.monster;
        instanceIds.push(enemy.id && count === 1 ? enemy.id : `${base}-${i}`);
      }
    }
    for (const id of combat.victoryWhen ?? []) {
      if (!instanceIds.includes(id)) problems.push(`${where}: victoryWhen "${id}" não existe`);
    }
    visitOutcome(combat.victory, `${where} (vitória)`);
    visitOutcome(combat.fled, `${where} (fuga)`);
  };

  for (const scene of scenes) {
    const where = `Cena ${scene.id}`;
    if (typeof scene.text === 'string' ? scene.text.trim() === '' : scene.text.length === 0) {
      problems.push(`${where}: sem texto`);
    }
    if (Array.isArray(scene.text)) {
      scene.text.forEach((v, i) => visitConditions(v.when, `${where}, texto ${i}`));
      const last = scene.text[scene.text.length - 1];
      if (last?.when?.length)
        problems.push(`${where}: a última variação de texto deve ser sem condição`);
    }
    visitEffects(scene.onEnter, where);

    const terminal = endsAdventure(scene.onEnter);
    if (!terminal && scene.choices.length === 0) problems.push(`${where}: beco sem saída`);
    if (!terminal && !scene.choices.some((c) => !c.requires?.length && !c.once)) {
      problems.push(`${where}: precisa de ao menos uma escolha sempre disponível`);
    }

    const ids = new Set<string>();
    for (const choice of scene.choices) {
      const cw = `${where}, escolha ${choice.id}`;
      if (ids.has(choice.id)) problems.push(`${cw}: id repetido`);
      if (Array.isArray(choice.label)) {
        choice.label.forEach((v, i) => visitConditions(v.when, `${cw}, rótulo ${i}`));
        if (choice.label.length === 0 || choice.label.at(-1)?.when?.length) {
          problems.push(`${cw}: a última variação do rótulo deve ser sem condição`);
        }
      } else if (choice.label.trim() === '') {
        problems.push(`${cw}: sem rótulo`);
      }
      ids.add(choice.id);
      if (choice.check && !choice.failure) problems.push(`${cw}: teste sem resultado de falha`);
      visitConditions(choice.requires, cw);
      visitOutcome(choice.success, cw);
      visitOutcome(choice.failure, `${cw} (falha)`);
    }
  }

  for (const { flag, where } of flagsRead) {
    if (!flagsSet.has(flag)) problems.push(`${where}: flag "${flag}" nunca é definida`);
  }
  for (const { sceneId, where } of scenesRead) {
    if (!byId.has(sceneId)) problems.push(`${where}: cena "${sceneId}" não existe`);
  }

  // Alcançabilidade a partir da cena inicial.
  const reached = new Set<string>();
  const queue = byId.has(startSceneId) ? [startSceneId] : [];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (reached.has(id)) continue;
    reached.add(id);
    for (const choice of byId.get(id)?.choices ?? []) {
      for (const next of [...outcomeTargets(choice.success), ...outcomeTargets(choice.failure)]) {
        if (byId.has(next)) queue.push(next);
      }
    }
  }
  for (const id of byId.keys()) {
    if (!reached.has(id)) problems.push(`Cena ${id}: inalcançável a partir de ${startSceneId}`);
  }

  if (options.requireEnding !== false && !scenes.some((s) => endsAdventure(s.onEnter))) {
    problems.push('A aventura não tem nenhuma cena final (endAdventure).');
  }

  return problems;
}
