import type { Monster } from '../../combat/types';

/** Primeira letra maiúscula. */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const CONTRACTIONS: Record<string, Record<string, string>> = {
  a: { o: 'ao', a: 'à', os: 'aos', as: 'às' },
  de: { o: 'do', a: 'da', os: 'dos', as: 'das' },
  em: { o: 'no', a: 'na', os: 'nos', as: 'nas' },
};

/**
 * Junta uma preposição ao nome com artigo: ("a", "o vestíbulo") → "ao vestíbulo";
 * ("de", "a galeria") → "da galeria". Sem artigo, só junta com espaço.
 */
export function withPreposition(preposition: 'a' | 'de' | 'em', name: string): string {
  const [article, ...rest] = name.split(' ');
  const merged = article ? CONTRACTIONS[preposition]?.[article] : undefined;
  return merged ? [merged, ...rest].join(' ') : `${preposition} ${name}`;
}

/** Artigo do começo em minúscula, para o nome no meio da frase: "As Tumbas X" → "as Tumbas X". */
export function midSentence(name: string): string {
  return /^(O|A|Os|As) /.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
}

const NUMBERS: Record<number, [masc: string, fem: string]> = {
  1: ['um', 'uma'],
  2: ['dois', 'duas'],
  3: ['três', 'três'],
  4: ['quatro', 'quatro'],
};

/** "um esqueleto", "duas aranhas gigantes", "Aldo". */
export function countMonster(monster: Monster, count: number): string {
  if (monster.article === '') return monster.name;
  const words = NUMBERS[count] ?? [String(count), String(count)];
  const number = monster.article === 'a' ? words[1] : words[0];
  const name = count === 1 ? monster.name : (monster.plural ?? `${monster.name}s`);
  return `${number} ${name}`;
}

/** "a, b e c". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}
