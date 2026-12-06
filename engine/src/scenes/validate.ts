import { parseDice } from '../core/dice';
import type { Condition, Effect, Scene } from './types';

/**
 * Validador de conteúdo. Devolve a lista de problemas (vazia = ok).
 * Roda nos testes para cada aventura.
 */
export function validateScenes(scenes: readonly Scene[], startSceneId: string): string[] {
  const problems: string[] = [];
  const byId = new Map<string, Scene>();
  for (const scene of scenes) {
    if (byId.has(scene.id)) problems.push(`Cena duplicada: ${scene.id}`);
    byId.set(scene.id, scene);
  }
  if (!byId.has(startSceneId)) problems.push(`Cena inicial não existe: ${startSceneId}`);

  const flagsSet = new Set<string>();
  const flagsRead: { flag: string; where: string }[] = [];

  const visitConditions = (conditions: readonly Condition[] | undefined, where: string) => {
    for (const c of conditions ?? []) {
      if (c.type === 'flag') flagsRead.push({ flag: c.flag, where });
      if (c.type === 'not') visitConditions([c.condition], where);
      if (c.type === 'any') visitConditions(c.conditions, where);
    }
  };

  const visitEffects = (effects: readonly Effect[] | undefined, where: string) => {
    for (const e of effects ?? []) {
      if (e.type === 'setFlag') flagsSet.add(e.flag);
      if (e.type === 'damage' || (e.type === 'heal' && e.dice !== 'full')) {
        try {
          parseDice(e.dice);
        } catch {
          problems.push(`${where}: dados inválidos "${e.dice}"`);
        }
      }
    }
  };

  const checkNext = (next: string | undefined, where: string) => {
    if (next !== undefined && !byId.has(next)) problems.push(`${where}: cena "${next}" não existe`);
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

    const terminal = scene.onEnter?.some((e) => e.type === 'endAdventure') ?? false;
    if (!terminal && scene.choices.length === 0) problems.push(`${where}: beco sem saída`);
    if (!terminal && !scene.choices.some((c) => !c.requires?.length && !c.once)) {
      problems.push(`${where}: precisa de ao menos uma escolha sempre disponível`);
    }

    const ids = new Set<string>();
    for (const choice of scene.choices) {
      const cw = `${where}, escolha ${choice.id}`;
      if (ids.has(choice.id)) problems.push(`${cw}: id repetido`);
      ids.add(choice.id);
      if (choice.check && !choice.failure) problems.push(`${cw}: teste sem resultado de falha`);
      visitConditions(choice.requires, cw);
      for (const outcome of [choice.success, choice.failure]) {
        if (!outcome) continue;
        visitEffects(outcome.effects, cw);
        checkNext(outcome.next, cw);
      }
    }
  }

  for (const { flag, where } of flagsRead) {
    if (!flagsSet.has(flag)) problems.push(`${where}: flag "${flag}" nunca é definida`);
  }

  // Alcançabilidade a partir da cena inicial.
  const reached = new Set<string>();
  const queue = byId.has(startSceneId) ? [startSceneId] : [];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (reached.has(id)) continue;
    reached.add(id);
    for (const choice of byId.get(id)?.choices ?? []) {
      for (const outcome of [choice.success, choice.failure]) {
        if (outcome?.next && byId.has(outcome.next)) queue.push(outcome.next);
      }
    }
  }
  for (const id of byId.keys()) {
    if (!reached.has(id)) problems.push(`Cena ${id}: inalcançável a partir de ${startSceneId}`);
  }

  if (!scenes.some((s) => s.onEnter?.some((e) => e.type === 'endAdventure'))) {
    problems.push('A aventura não tem nenhuma cena final (endAdventure).');
  }

  return problems;
}
