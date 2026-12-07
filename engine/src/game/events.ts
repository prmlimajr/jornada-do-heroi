import type { SkillId } from '../character/skills';
import { SKILLS } from '../character/skills';
import { DAMAGE_TYPE_NAMES, type DamageType } from '../combat/types';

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
  | { type: 'mp'; amount: number; mp: number; maxMp: number }
  | { type: 'death'; name: string; cause: string }
  | { type: 'adventureEnd'; result: 'victory' | 'retreat' }
  | { type: 'combatStart'; enemies: string[] }
  | { type: 'initiative'; order: string[] }
  | {
      type: 'attack';
      /** "Você" ou "O rato gigante 1". */
      attacker: string;
      /** "o rato gigante 1" ou "você". */
      target: string;
      /** "a espada longa", "uma mordida". */
      weapon: string;
      byHero: boolean;
      natural: number;
      bonus: number;
      total: number;
      defense: number;
      hit: boolean;
      crit: boolean;
      damage: number;
      damageType: DamageType;
      /** Notas como "furtivo", "especial, 1 PM". */
      notes: string[];
      targetHp: number;
      targetMaxHp: number;
    }
  | { type: 'enemyDown'; name: string }
  /** Entrou numa masmorra gerada. */
  | { type: 'dungeon'; name: string; nd: number; depth: number }
  /** Item ganho, perdido, deixado para trás (sem espaço) ou usado. */
  | {
      type: 'item';
      change: 'gain' | 'lose' | 'leftBehind' | 'use';
      /** "a poção de cura", "2 rações de viagem". */
      item: string;
    }
  | { type: 'levelUp'; level: number; hp: number; mp: number }
  /** Poder novo (escolhido ou ganho com o nível). */
  | { type: 'power'; name: string }
  /** Equipou ou guardou um item. */
  | { type: 'equip'; item: string; equipped: boolean }
  | { type: 'discovery'; text: string }
  /** Missão aceita, com progresso, cumprida, entregue ou abandonada. */
  | {
      type: 'quest';
      change: 'accepted' | 'progress' | 'done' | 'claimed' | 'abandoned';
      title: string;
      progress?: number;
      goal?: number;
    }
  /** Chegou a uma região do mapa-múndi. */
  | { type: 'region'; name: string; levels: [number, number]; first: boolean }
  | { type: 'combatEnd'; result: 'victory' | 'fled' | 'rescued' }
  /** O herói caiu, mas a dificuldade o deixou à beira da morte (1 PV). */
  | { type: 'rescue'; cause: string; goldLost: number; rescuesLeft: number };

const ITEM_TEXT: Record<'gain' | 'lose' | 'leftBehind' | 'use', (item: string) => string> = {
  gain: (item) => `Você pega ${item}.`,
  lose: (item) => `Você perde ${item}.`,
  leftBehind: (item) => `Sem espaço na mochila, você deixa ${item} para trás.`,
  use: (item) => `Você usa ${item}.`,
};

type QuestEvent = Extract<GameEvent, { type: 'quest' }>;
const QUEST_TEXT: Record<QuestEvent['change'], (e: QuestEvent) => string> = {
  accepted: (e) => `Missão aceita: ${e.title}.`,
  progress: (e) => `${e.title}: ${e.progress ?? 0} de ${e.goal ?? 0}.`,
  done: (e) => `Missão cumprida: ${e.title}. Volte a uma taverna para receber a recompensa.`,
  claimed: (e) => `Recompensa recebida: ${e.title}.`,
  abandoned: (e) => `Você desiste da missão: ${e.title}.`,
};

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
    case 'mp':
      return `Você recupera ${event.amount} PM. PM ${event.mp}/${event.maxMp}.`;
    case 'death':
      return `${event.name} cai e não se levanta mais. A jornada termina aqui.`;
    case 'adventureEnd':
      return event.result === 'victory'
        ? 'Aventura concluída!'
        : 'Você deixa a aventura para trás, por enquanto.';
    case 'combatStart':
      return `Combate! ${capitalize(listNames(event.enemies))}.`;
    case 'initiative':
      return `Iniciativa: ${event.order.join(', ')}.`;
    case 'attack': {
      const roll = `${event.natural} ${signed(event.bonus)} = ${event.total} contra Defesa ${event.defense}`;
      const notes = event.notes.length ? ` (${event.notes.join(', ')})` : '';
      const head = `${event.attacker} ataca ${event.target} com ${event.weapon}${notes}: ${roll}`;
      if (!event.hit) return `${head}, erro.`;
      const type = DAMAGE_TYPE_NAMES[event.damageType];
      const hitText = event.crit ? 'acerto crítico!' : 'acerto!';
      const pv = `PV ${event.targetHp}/${event.targetMaxHp}`;
      if (event.damage === 0) return `${head}, ${hitText} O golpe não causa dano.`;
      return event.byHero
        ? `${head}, ${hitText} ${event.damage} de dano de ${type}.`
        : `${head}, ${hitText} Você sofre ${event.damage} de dano de ${type}. ${pv}.`;
    }
    case 'enemyDown':
      return `${capitalize(event.name)} está fora de combate.`;
    case 'dungeon':
      return `— ${event.name} (masmorra ${event.depth}, ND ${event.nd}) —`;
    case 'discovery':
      return event.text;
    case 'quest':
      return QUEST_TEXT[event.change](event);
    case 'region':
      return `— ${event.name} (níveis ${event.levels[0]} a ${event.levels[1]}) —`;
    case 'item':
      return ITEM_TEXT[event.change](event.item);
    case 'levelUp':
      return `Você chegou ao nível ${event.level}! +${event.hp} PV, +${event.mp} PM.`;
    case 'power':
      return `Novo poder: ${event.name}.`;
    case 'equip':
      return event.equipped ? `Você equipa ${event.item}.` : `Você guarda ${event.item}.`;
    case 'combatEnd':
      if (event.result === 'rescued') return 'A luta acaba sem você.';
      return event.result === 'victory' ? 'Vitória no combate!' : 'Você escapa do combate.';
    case 'rescue': {
      const gold =
        event.goldLost > 0
          ? ` Quando acorda, faltam ${event.goldLost} peças de ouro na bolsa.`
          : '';
      const left =
        event.rescuesLeft === Infinity
          ? ''
          : event.rescuesLeft === 0
            ? ' Da próxima vez, não haverá volta.'
            : '';
      return `Derrubado por ${event.cause}, você fica à beira da morte, mas o destino ainda não terminou com você. Acorda com 1 PV.${gold}${left}`;
    }
  }
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
}
