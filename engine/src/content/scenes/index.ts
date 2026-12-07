import type { Adventure, Scene } from '../../scenes/types';
import { criptaDoMoinho, criptaScenes } from './cripta-do-moinho';

/** Aventuras disponíveis e todas as cenas delas. Nova aventura: importe e registre aqui. */
export const ADVENTURES: { adventure: Adventure; scenes: Scene[] }[] = [
  { adventure: criptaDoMoinho, scenes: criptaScenes },
];

const SCENES = new Map<string, Scene>(
  ADVENTURES.flatMap(({ scenes }) => scenes.map((s) => [s.id, s] as const)),
);

export function getScene(id: string): Scene | undefined {
  return SCENES.get(id);
}

/** Aventura procedural: uma masmorra gerada atrás da outra, cada vez mais funda. */
export const DUNGEON_ADVENTURE: Adventure = {
  id: 'masmorra',
  name: 'Masmorras aleatórias',
  startSceneId: '',
  procedural: {},
};

export function getAdventure(id: string): Adventure | undefined {
  if (id === DUNGEON_ADVENTURE.id) return DUNGEON_ADVENTURE;
  return ADVENTURES.find(({ adventure }) => adventure.id === id)?.adventure;
}
