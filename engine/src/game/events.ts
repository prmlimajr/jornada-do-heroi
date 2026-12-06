import type { SkillId } from '../character/skills';
import { SKILLS } from '../character/skills';

/** Tudo o que aconteceu num `step`, em ordem. A UI transforma em log. */
export type GameEvent =
  | { type: 'narration'; text: string }
  | {
      type: 'check';
      skill: SkillId;
      natural: number;
      bonus: number;
      total: number;
      dc: number;
      success: boolean;
    }
  | { type: 'xp'; amount: number; total: number }
  | { type: 'gold'; amount: number; total: number }
  | { type: 'damage'; amount: number; hp: number; maxHp: number }
  | { type: 'heal'; amount: number; hp: number; maxHp: number }
  | { type: 'death'; name: string }
  | { type: 'adventureEnd'; result: 'victory' | 'retreat' };

const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);

/** Texto do log em português para cada evento. */
export function describeEvent(event: GameEvent): string {
  switch (event.type) {
    case 'narration':
      return event.text;
    case 'check':
      return (
        `${SKILLS[event.skill].name}: ${event.natural} ${signed(event.bonus)} = ${event.total} ` +
        `contra CD ${event.dc}, ${event.success ? 'sucesso' : 'falha'}.`
      );
    case 'xp':
      return `+${event.amount} XP (total ${event.total}).`;
    case 'gold':
      return event.amount >= 0
        ? `+${event.amount} peças de ouro (total ${event.total}).`
        : `−${-event.amount} peças de ouro (total ${event.total}).`;
    case 'damage':
      return `Você sofre ${event.amount} de dano. PV ${event.hp}/${event.maxHp}.`;
    case 'heal':
      return `Você recupera ${event.amount} PV. PV ${event.hp}/${event.maxHp}.`;
    case 'death':
      return `${event.name} tomba e não se levanta mais. A jornada termina aqui.`;
    case 'adventureEnd':
      return event.result === 'victory'
        ? 'Aventura concluída!'
        : 'Você deixa a aventura para trás, por enquanto.';
  }
}
