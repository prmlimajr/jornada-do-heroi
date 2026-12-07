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

/** O mapa-múndi: cidade, missões, masmorras das regiões e viagens (world/). */
export const WORLD_ADVENTURE: Adventure = {
  id: 'mundo',
  name: 'Jornada pelo mundo',
  startSceneId: '',
  world: true,
};

export function getAdventure(id: string): Adventure | undefined {
  if (id === DUNGEON_ADVENTURE.id) return DUNGEON_ADVENTURE;
  if (id === WORLD_ADVENTURE.id) return WORLD_ADVENTURE;
  return ADVENTURES.find(({ adventure }) => adventure.id === id)?.adventure;
}
